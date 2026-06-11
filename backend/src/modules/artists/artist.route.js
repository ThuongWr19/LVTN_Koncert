import express from "express";
import { getArtists, createArtists, updateArtist, deleteArtist, getArtistById } from "./artist.controller.js";
import { verifyToken, isAdmin } from "../../middleware/middleware.js";
import { role } from "../../middleware/role.js";

const router = express.Router();

router.get("/", getArtists);
router.get("/:id", getArtistById);

router.post("/", verifyToken, role(["owner", "manager"]), createArtists);
router.put("/:id", verifyToken, role(["owner", "manager"]), updateArtist);
router.delete("/:id", verifyToken, role(["owner", "manager"]), deleteArtist);

export default router;
