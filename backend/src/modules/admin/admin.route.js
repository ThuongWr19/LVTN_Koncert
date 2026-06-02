import express from "express";
import {
	getAllUsers,
	toggleLockUser,
	getOrganizerRequests,
	approveOrganizerRequest,
	rejectOrganizerRequest,
	toggleLockOrganization,
	getAllEvents,
	approveEvent,
	getVenues,
	createVenue,
	updateVenue,
	deleteVenue,
	toggleLockEvent,
} from "./admin.controller.js";
import { verifyToken, isAdmin } from "../../middleware/middleware.js";

const router = express.Router();

router.use(verifyToken, isAdmin);

router.get("/users", getAllUsers);
router.put("/users/:userId/lock", toggleLockUser);

router.get("/organizer/requests", getOrganizerRequests);
router.post("/organizer/requests/:requestId/approve", approveOrganizerRequest);
router.post("/organizer/requests/:requestId/reject", rejectOrganizerRequest);
router.put("/organizers/:orgId/lock", toggleLockOrganization);

router.get("/events", getAllEvents);
router.post("/events/:eventId/approve", approveEvent);
router.put("/events/:eventId/lock", toggleLockEvent);

router.get("/venues", getVenues);
router.post("/venues", createVenue);
router.put("/venues/:id", updateVenue);
router.delete("/venues/:id", deleteVenue);

export default router;
