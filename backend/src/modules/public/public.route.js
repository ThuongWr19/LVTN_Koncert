import express from "express";
import { getPublicEvents, getEventDetail, getPublicCategories, getPublicVenues, getPublicVenueDetail, getPublicArtists, getPublicArtistDetail, getPublicOrganizerDetail, getPublicOrganizers, getEventReviews, getPublicSettings } from "./public.controller.js";

const router = express.Router();

router.get("/events", getPublicEvents);
router.get("/events/:eventId", getEventDetail);
router.get("/events/:eventId/reviews", getEventReviews);
router.get("/categories", getPublicCategories);
router.get("/venues", getPublicVenues);
router.get("/venues/:id", getPublicVenueDetail);
router.get("/artists", getPublicArtists);
router.get("/artists/:id", getPublicArtistDetail);
router.get("/organizers", getPublicOrganizers);
router.get("/organizers/:id", getPublicOrganizerDetail);
router.get("/settings", getPublicSettings);

export default router;
