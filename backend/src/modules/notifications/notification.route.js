import express from "express";
import { verifyToken } from "../../middleware/middleware.js";
import { getUserNotifications, markAsRead, markAllAsRead, testNotification } from "./notification.controller.js";

const router = express.Router();

router.get("/", verifyToken, getUserNotifications);
router.put("/:id/read", verifyToken, markAsRead);
router.put("/read-all", verifyToken, markAllAsRead);
router.post("/test", verifyToken, testNotification);

export default router;
