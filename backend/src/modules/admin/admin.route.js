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
    getEventDetails,
    forceCancelEvent,
    approveEvent,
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
    getAdvertisementPackages,
    createAdvertisementPackage,
    updateAdvertisementPackage,
    createAdvertisementOrder,
    getEventAdvertisementOrders,
    cancelAdvertisementOrder,
} from "./admin.controller.js";
import { verifyToken, isAdmin } from "../../middleware/middleware.js";
import { uploadCloud } from "../../middleware/upload.middleware.js";

const router = express.Router();

// Advertisements Routes (B2B) - Organizer accessible
router.get("/advertisements/packages", verifyToken, getAdvertisementPackages); 
router.post("/advertisements/orders", verifyToken, createAdvertisementOrder);
router.get("/advertisements/orders/:eventId", verifyToken, getEventAdvertisementOrders);
router.post("/advertisements/orders/:orderId/cancel", verifyToken, cancelAdvertisementOrder);

// --- Admin Only Routes Below ---
router.use(verifyToken, isAdmin);

router.post("/advertisements/packages", createAdvertisementPackage);
router.put("/advertisements/packages/:id", updateAdvertisementPackage);

router.get("/users", getAllUsers);
router.get("/users/:userId/details", getUserDetails);
router.put("/users/:userId/lock", toggleLockUser);

router.get("/organizer/requests", getOrganizerRequests);
router.post("/organizer/requests/:requestId/approve", approveOrganizerRequest);
router.post("/organizer/requests/:requestId/reject", rejectOrganizerRequest);
router.get("/organizers", getAllOrganizations);
router.put("/organizers/:orgId/lock", toggleLockOrganization);

router.get("/events", getAllEvents);
router.get("/events/cancellations", getEventCancellationRequests);
router.get("/events/:eventId", getEventDetails);
router.post("/events/:eventId/approve", approveEvent);
router.post("/events/:eventId/force-cancel", forceCancelEvent);
router.post("/events/:eventId/cancellation/approve", approveEventCancellation);
router.post("/events/:eventId/cancellation/reject", rejectEventCancellation);
router.put("/events/:eventId/lock", toggleLockEvent);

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
