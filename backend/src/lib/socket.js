import { Server } from "socket.io";
import http from "http";
import express from "express";

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
    cors: {
        origin: ["http://localhost:5173", "https://chatapp-frontend-sandy-ten.vercel.app"],
        credentials: true,
    },
});

// Map userId -> socketId for online user tracking
const userSocketMap = {}; // { userId: socketId }

export function getReceiverSocketId(userId) {
    return userSocketMap[userId];
}

io.on("connection", (socket) => {
    console.log("🟢 User connected:", socket.id);

    const userId = socket.handshake.query.userId;

    if (userId && userId !== "undefined") {
        userSocketMap[userId] = socket.id;
    }

    // Broadcast online users list to all connected clients
    io.emit("getOnlineUsers", Object.keys(userSocketMap));

    socket.on("disconnect", () => {
        console.log("🔴 User disconnected:", socket.id);

        if (userId && userSocketMap[userId]) {
            delete userSocketMap[userId];
        }

        // Broadcast updated online users list
        io.emit("getOnlineUsers", Object.keys(userSocketMap));
    });
});

export { io, app, server };
