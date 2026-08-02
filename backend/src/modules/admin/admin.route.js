import express from "express";
import {
    getAllUsers,
    toggleLockUser,
    getUserDetails,
    getOrganizerRequests,
    approveOrganizerRequest,
    rejectOrganizerRequest,
    getAllOrganizations,
    toggleLockOrganization,
    getAllEvents,
    approveEvent,
    toggleEventFeatured,
    getVenues,
    getVenueById,
    createVenue,
    updateVenue,
    deleteVenue,
    toggleLockEvent,
    approveEventCancellation,
    rejectEventCancellation,
    getEventCancellationRequests,
    getSettings,
    updateSettings,
    getCategories,
    createCategory,
    updateCategory,
    deleteCategory,
    getAuditLogs,
    getDashboardStats,
    updatePlatformFee,
    getPlatformFees,
    deletePlatformFee,
    getWithdrawals,
    approveWithdrawal,
    rejectWithdrawal,
    getFinanceStats,
} from "./admin.controller.js";
import { verifyToken, isAdmin } from "../../middleware/middleware.js";
import { uploadCloud } from "../../middleware/upload.middleware.js";

const router = express.Router();

router.use(verifyToken, isAdmin);

router.get("/users", getAllUsers);
router.get("/users/:userId/details", getUserDetails);
router.put("/users/:userId/lock", toggleLockUser);

router.get("/organizer/requests", getOrganizerRequests);
router.post("/organizer/requests/:requestId/approve", approveOrganizerRequest);
router.post("/organizer/requests/:requestId/reject", rejectOrganizerRequest);
router.get("/organizers", getAllOrganizations);
router.put("/organizers/:orgId/lock", toggleLockOrganization);

router.get("/events", getAllEvents);
router.post("/events/:eventId/approve", approveEvent);
router.post("/events/:eventId/cancellation/approve", approveEventCancellation);
router.post("/events/:eventId/cancellation/reject", rejectEventCancellation);
router.get("/events/cancellations", getEventCancellationRequests);
router.put("/events/:eventId/lock", toggleLockEvent);
router.put("/events/:eventId/featured", toggleEventFeatured);

router.get("/venues", getVenues);
router.get("/venues/:id", getVenueById);
router.post("/venues", createVenue);
router.put("/venues/:id", updateVenue);
router.delete("/venues/:id", deleteVenue);

router.get("/categories", getCategories);
router.post("/categories", createCategory);
router.put("/categories/:id", updateCategory);
router.delete("/categories/:id", deleteCategory);

router.get("/audit-logs", getAuditLogs);
router.get("/settings", getSettings);
router.put("/settings", updateSettings);
router.get("/dashboard/stats", getDashboardStats);

router.get("/platform/fees", getPlatformFees);
router.put("/platform/fees", updatePlatformFee);
router.delete("/platform/fees/:id", deletePlatformFee);

// Finance Routes
router.get("/finances/stats", getFinanceStats);
router.get("/finances/withdrawals", getWithdrawals);
router.put("/finances/withdrawals/:id/approve", uploadCloud.single("proofImage"), approveWithdrawal);
router.put("/finances/withdrawals/:id/reject", rejectWithdrawal);

export default router;
