import express from "express";
import { getPublicEvents, getEventDetail, getPublicCategories, getPublicVenues, getPublicArtists, getPublicOrganizers, getArtistDetail, getOrganizerDetail } from "./public.controller.js";

const router = express.Router();

router.get("/events", getPublicEvents);
router.get("/events/:eventId", getEventDetail);
router.get("/categories", getPublicCategories);
router.get("/venues", getPublicVenues);
router.get("/artists", getPublicArtists);
router.get("/artists/:id", getArtistDetail);
router.get("/organizers", getPublicOrganizers);
router.get("/organizers/:id", getOrganizerDetail);

export default router;
