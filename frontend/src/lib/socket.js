import { io } from "socket.io-client";

const BASE_URL = import.meta.env.MODE === "development"
    ? "http://localhost:3000"
    : "https://chatapp-backend-psi-mocha.vercel.app";

let socket = null;

export const connectSocket = (userId) => {
    if (socket?.connected) return socket;

    socket = io(BASE_URL, {
        query: { userId },
        withCredentials: true,
        transports: ["websocket", "polling"],
    });

    socket.connect();
    return socket;
};

export const disconnectSocket = () => {
    if (socket) {
        socket.disconnect();
        socket = null;
    }
};

export const getSocket = () => socket;
