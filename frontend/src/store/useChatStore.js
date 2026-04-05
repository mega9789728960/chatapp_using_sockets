import { create } from "zustand";
import axiosInstance from "../lib/axios";
import toast from "react-hot-toast";
import { getSocket } from "../lib/socket";

export const useChatStore = create((set, get) => ({
    users: [],
    messages: [],
    selectedUser: null,
    isUsersLoading: false,
    isMessagesLoading: false,
    searchResults: [],
    isSearching: false,

    getUsers: async () => {
        set({ isUsersLoading: true });
        try {
            const res = await axiosInstance.get("/messages/users");
            set({ users: res.data });
        } catch (error) {
            const msg = error.response?.data?.message || "Failed to fetch users";
            toast.error(msg);
        } finally {
            set({ isUsersLoading: false });
        }
    },

    getMessages: async (userId) => {
        set({ isMessagesLoading: true });
        try {
            const res = await axiosInstance.get(`/messages/${userId}`);
            set({ messages: res.data });
        } catch (error) {
            const msg = error.response?.data?.message || "Failed to fetch messages";
            toast.error(msg);
        } finally {
            set({ isMessagesLoading: false });
        }
    },

    sendMessage: async (messageData) => {
        const { selectedUser, messages } = get();
        try {
            const res = await axiosInstance.post(`/messages/send/${selectedUser._id}`, messageData);
            set({ messages: [...messages, res.data] });
        } catch (error) {
            const msg = error.response?.data?.message || "Failed to send message";
            toast.error(msg);
        }
    },

    searchUsers: async (email) => {
        set({ isSearching: true, searchResults: [] });
        try {
            const res = await axiosInstance.post("/messages/search", { email });
            set({ searchResults: res.data });
        } catch (error) {
            const msg = error.response?.data?.message || "Failed to search users";
            toast.error(msg);
        } finally {
            set({ isSearching: false });
        }
    },

    clearSearchResults: () => {
        set({ searchResults: [], isSearching: false });
    },

    deleteMessage: async (messageId) => {
        try {
            await axiosInstance.delete(`/messages/${messageId}`);
            const { messages } = get();
            set({ messages: messages.filter((m) => m._id !== messageId) });
            toast.success("Message deleted for everyone");
        } catch (error) {
            const msg = error.response?.data?.message || "Failed to delete message";
            toast.error(msg);
        }
    },

    deleteMessageForMe: async (messageId) => {
        try {
            await axiosInstance.patch(`/messages/deleteforme/${messageId}`);
            const { messages } = get();
            set({ messages: messages.filter((m) => m._id !== messageId) });
            toast.success("Message deleted for you");
        } catch (error) {
            const msg = error.response?.data?.message || "Failed to delete message";
            toast.error(msg);
        }
    },

    deleteChatForMe: async (otherUserId) => {
        try {
            await axiosInstance.patch(`/messages/deletechat/${otherUserId}`);
            set({ messages: [], selectedUser: null });
            // Refresh sidebar to remove the user if no messages remain
            get().getUsers();
            toast.success("Chat deleted for you");
        } catch (error) {
            const msg = error.response?.data?.message || "Failed to delete chat";
            toast.error(msg);
        }
    },

    setSelectedUser: (user) => {
        set({ selectedUser: user, messages: [] });
    },

    // Subscribe to real-time incoming messages via Socket.IO
    subscribeToMessages: () => {
        const { selectedUser } = get();
        if (!selectedUser) return;

        const socket = getSocket();
        if (!socket) return;

        // Remove any existing listener to avoid duplicates
        socket.off("newMessage");

        socket.on("newMessage", (newMessage) => {
            // Only add the message if it's from the currently selected user
            const isFromSelectedUser = newMessage.senderId === selectedUser._id;
            if (!isFromSelectedUser) return;

            set({ messages: [...get().messages, newMessage] });
        });
    },

    // Unsubscribe from real-time messages
    unsubscribeFromMessages: () => {
        const socket = getSocket();
        if (socket) {
            socket.off("newMessage");
        }
    },
}));
