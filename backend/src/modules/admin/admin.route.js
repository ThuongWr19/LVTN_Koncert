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
	updateSettings,
	getCategories,
	createCategory,
	updateCategory,
	deleteCategory,
	getAuditLogs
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

router.get("/categories", getCategories);
router.post("/categories", createCategory);
router.put("/categories/:id", updateCategory);
router.delete("/categories/:id", deleteCategory);

router.get("/audit-logs", getAuditLogs);
router.put("/settings", updateSettings);

export default router;