import express from "express";
import { getPublicEvents, getEventDetail, getPublicCategories, getPublicVenues, getPublicArtists } from "./public.controller.js";

const router = express.Router();

router.get("/events", getPublicEvents);
router.get("/events/:eventId", getEventDetail);
router.get("/categories", getPublicCategories);
router.get("/venues", getPublicVenues);
router.get("/artists", getPublicArtists);

export default router;
