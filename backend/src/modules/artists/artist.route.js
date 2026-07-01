import express from "express";
import { getArtists, createArtists, updateArtist, deleteArtist, getArtistById, getArtistRequests, approveArtist, rejectArtist } from "./artist.controller.js";
import { verifyToken, isAdmin } from "../../middleware/middleware.js";
import { role } from "../../middleware/role.js";
import { uploadArtist } from "../../middleware/upload.middleware.js";

const router = express.Router();

const verifyAdminOrOrganizer = async (req, res, next) => {
    if (req.user && req.user.role === "admin") return next();
    return role(["owner", "manager"])(req, res, next);
};

router.get("/requests", verifyToken, isAdmin, getArtistRequests);
router.get("/", getArtists);
router.get("/:id", getArtistById);

router.post("/", verifyToken, verifyAdminOrOrganizer, uploadArtist.single("image"), createArtists);
router.put("/:id/approve", verifyToken, isAdmin, approveArtist);
router.put("/:id/reject", verifyToken, isAdmin, rejectArtist);
router.put("/:id", verifyToken, verifyAdminOrOrganizer, uploadArtist.single("image"), updateArtist);
router.delete("/:id", verifyToken, verifyAdminOrOrganizer, deleteArtist);

export default router;
