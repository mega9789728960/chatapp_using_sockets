import express from "express";
import { protectRoute } from "../middlewares/auth.middleware.js";
import { getusersforsidebar, getmessages, sendmessage, searchuser, deletemessage, deleteForMe, deleteChatForMe } from "../controllers/message.controller.js";

const router = express.Router();

router.get("/users", protectRoute, getusersforsidebar);
router.get("/:id", protectRoute, getmessages);
router.post("/send/:id", protectRoute, sendmessage);
router.post("/search", protectRoute, searchuser);
router.delete("/:id", protectRoute, deletemessage);
router.patch("/deleteforme/:messageId", protectRoute, deleteForMe);
router.patch("/deletechat/:otherUserId", protectRoute, deleteChatForMe);

export default router;

