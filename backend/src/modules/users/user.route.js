import express from "express";
import { getMe, updateMe, changePassword, checkFollowArtist, toggleFollowArtist, getFollowedArtists } from "./user.controller.js";
import { verifyToken } from "../../middleware/middleware.js";
import { uploadCloud } from "../../middleware/upload.middleware.js";

const router = express.Router();
router.get("/me", verifyToken, getMe);
router.put("/me", verifyToken, uploadCloud.single("avatar"), updateMe);
router.post("/me/change-password", verifyToken, changePassword);

router.get("/artists/following", verifyToken, getFollowedArtists);
router.get("/artists/:id/follow", verifyToken, checkFollowArtist);
router.post("/artists/:id/follow", verifyToken, toggleFollowArtist);

export default router;
