import User from "../models/user.modals.js";
import Message from "../models/message.model.js";
import cloudinary from "../lib/cloudinary.js";
import { getReceiverSocketId, io } from "../lib/socket.js";

export const getusersforsidebar = async (req, res) => {
    try {
        const loggedInUserId = req.user._id;

        // Step 1: Find only messages that are still visible to the logged-in user
        // - If logged-in user is the sender → deleteformeforsender must be false
        // - If logged-in user is the receiver → deleteformeforreceiver must be false
        const messages = await Message.find({
            $or: [
                { senderId: loggedInUserId, deleteformeforsender: false },
                { receiverId: loggedInUserId, deleteformeforreceiver: false }
            ]
        });

        // Step 2: Extract unique user IDs from visible messages only
        const userIds = new Set();

        messages.forEach((msg) => {
            if (msg.senderId.toString() !== loggedInUserId.toString()) {
                userIds.add(msg.senderId.toString());
            }
            if (msg.receiverId.toString() !== loggedInUserId.toString()) {
                userIds.add(msg.receiverId.toString());
            }
        });

        // Step 3: Fetch only those users who have visible messages
        const users = await User.find({
            _id: { $in: Array.from(userIds) }
        }).select("-password");

        res.status(200).json(users);

    } catch (error) {
        console.log("Error in getusersforsidebar:", error.message);
        res.status(500).json({ message: "Internal server error" });
    }
};

export const getmessages = async (req, res) => {
    try {
        const { id: userToChatId } = req.params;
        const loggedInUserId = req.user._id;
        const messages = await Message.find({
            $or: [
                { senderId: loggedInUserId, receiverId: userToChatId, deleteformeforsender: false },
                { senderId: userToChatId, receiverId: loggedInUserId, deleteformeforreceiver: false }
            ]
        }).sort({ timestamp: 1 });
        res.status(200).json(messages);
    } catch (error) {
        console.log("Error in getmessages:", error.message);
        res.status(500).json({ message: "Internal server error" });
    }
};

export const sendmessage = async (req, res) => {
    try {
        const { message, image } = req.body;
        const { id: receiverId } = req.params;
        const senderId = req.user._id;

        let imageUrl;
        if (image) {
            const result = await cloudinary.uploader.upload(image);
            imageUrl = result.secure_url;
        }

        const newMessage = await Message.create({
            senderId,
            receiverId,
            message: message || "",
            image: imageUrl
        });

        // Real-time: emit the new message to the receiver if they're online
        const receiverSocketId = getReceiverSocketId(receiverId);
        if (receiverSocketId) {
            io.to(receiverSocketId).emit("newMessage", newMessage);
        }

        res.status(201).json(newMessage);
    } catch (error) {
        console.log("Error in sendmessage:", error.message);
        res.status(500).json({ message: "Internal server error" });
    }
};


export const searchuser = async (req, res) => {
    try {
        const { email } = req.body;
        const users = await User.find({ email }).select("-password");
        res.status(200).json(users);
    } catch (error) {
        console.log("Error in searchuser:", error.message);
        res.status(500).json({ message: "Internal server error" });
    }
}

export const deletemessage = async (req, res) => {
    try {
        const { id } = req.params;
        const message = await Message.findById(id);
        if (!message) {
            return res.status(404).json({ message: "Message not found" });
        }
        if (message.senderId.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: "Unauthorized" });
        }
        await message.deleteOne();
        res.status(200).json({ message: "Message deleted successfully" });
    } catch (error) {
        console.log("Error in deletemessage:", error.message);
        res.status(500).json({ message: "Internal server error" });
    }
}

export const deleteForMe = async (req, res) => {
    try {
        const loggedInUserId = req.user._id;
        const { messageId } = req.params;

        const message = await Message.findById(messageId);

        if (!message) {
            return res.status(404).json({ message: "Message not found" });
        }

        // If logged-in user is sender
        if (message.senderId.toString() === loggedInUserId.toString()) {
            message.deleteformeforsender = true;
        }
        // If logged-in user is receiver
        else if (message.receiverId.toString() === loggedInUserId.toString()) {
            message.deleteformeforreceiver = true;
        }
        else {
            return res.status(403).json({ message: "Not authorized" });
        }

        // If both deleted → permanently remove from DB
        if (message.deleteformeforsender && message.deleteformeforreceiver) {
            await Message.findByIdAndDelete(messageId);
            return res.status(200).json({ message: "Message permanently deleted" });
        }

        await message.save();

        res.status(200).json({ message: "Message deleted for you" });

    } catch (error) {
        console.log("Error in deleteForMe:", error.message);
        res.status(500).json({ message: "Internal server error" });
    }
};

export const deleteChatForMe = async (req, res) => {
    try {
        const loggedInUserId = req.user._id;
        const { otherUserId } = req.params;

        // 1️⃣ Delete where logged-in user is sender
        await Message.updateMany(
            {
                senderId: loggedInUserId,
                receiverId: otherUserId
            },
            {
                $set: { deleteformeforsender: true }
            }
        );

        // 2️⃣ Delete where logged-in user is receiver
        await Message.updateMany(
            {
                senderId: otherUserId,
                receiverId: loggedInUserId
            },
            {
                $set: { deleteformeforreceiver: true }
            }
        );

        res.status(200).json({ message: "Chat deleted for you" });

    } catch (error) {
        console.log("Error in deleteChatForMe:", error.message);
        res.status(500).json({ message: "Internal server error" });
    }
};

