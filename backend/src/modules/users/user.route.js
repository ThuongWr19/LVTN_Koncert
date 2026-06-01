import express from "express";
import { getMe, updateMe, changePassword } from "./user.controller.js";
import { verifyToken } from "../../middlewares/auth.middleware.js";
import { uploadCloud } from "../../middlewares/upload.middleware.js";

const router = express.Router();
router.get("/me", verifyToken, getMe);
router.put("/me", verifyToken, uploadCloud.single("avatar"), updateMe);
router.post("/me/change-password", verifyToken, changePassword);
export default router;
