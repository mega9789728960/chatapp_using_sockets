import "./config/dotenv.js";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import authRoutes from "./routes/auth.route.js";
import messageRoutes from "./routes/message.routes.js";
import connectDB from "./lib/db.js";
import { app, server } from "./lib/socket.js";

const PORT = process.env.PORT || 3000;

app.use(cors({
    origin: ["http://localhost:5173", "https://chatapp-frontend-sandy-ten.vercel.app"],
    credentials: true
}));
app.use(express.json({ limit: "5mb" }));
app.use(cookieParser());

// Connect to DB before handling any request (critical for serverless)
app.use(async (req, res, next) => {
    try {
        await connectDB();
        next();
    } catch (error) {
        console.error("Failed to connect to MongoDB:", error.message);
        res.status(500).json({ message: "Database connection failed" });
    }
});

app.use("/api/auth", authRoutes);
app.use("/api/messages", messageRoutes);

// For local development — use `server.listen` instead of `app.listen`
// so that Socket.IO shares the same HTTP server
if (process.env.NODE_ENV !== "production") {
    server.listen(PORT, () => {
        console.log(`🚀 Server is running on port ${PORT}`);
    });
}

// Export for Vercel serverless
export default app;
