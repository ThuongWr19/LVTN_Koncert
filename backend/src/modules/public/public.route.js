import express from "express";
import { getPublicEvents, getPublicCategories, getPublicVenues } from "./public.controller.js";

const router = express.Router();

router.get("/events", getPublicEvents);
router.get("/categories", getPublicCategories);
router.get("/venues", getPublicVenues);

export default router;
