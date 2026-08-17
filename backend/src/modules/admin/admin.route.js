import express from "express";
import {
    getVenues,
    createVenue,
    getVenueById,
    updateVenue,
    deleteVenue,
    getCategories,
    createCategory,
    updateCategory,
    deleteCategory,
} from "./controllers/admin.venue.controller.js";
import {
    getAllUsers,
    getUserDetails,
    toggleLockUser,
    adminTopupUser,
    getUserTickets,
    getUserWalletTransactions
} from "./controllers/admin.user.controller.js";
import {
    getSystemVouchers,
    createSystemVoucher,
    updateSystemVoucher,
} from "./controllers/admin.voucher.controller.js";
import {
    getOrganizerRequests,
    approveOrganizerRequest,
    rejectOrganizerRequest,
    getAllOrganizations,
    toggleLockOrganization,
    getOrganizerDetails
} from "./controllers/admin.organizer.controller.js";
import {
    getAllEvents,
    getEventDetails,
    forceCancelEvent,
    approveEvent,
    toggleLockEvent,
    approveEventCancellation,
    rejectEventCancellation,
    getEventCancellationRequests,
    getEventOrders,
    getEventTickets,
    getEventTicketDetails,
    cancelAndRefundOrder,
    toggleEventResale
} from "./controllers/admin.event.controller.js";
import {
    getResaleTransfers,
    getResaleOrders,
    cancelResaleTransfer
} from "./controllers/admin.resale.controller.js";
import {
    getDashboardStats,
} from "./controllers/admin.dashboard.controller.js";
import {
    getBiDashboard,
    exportBiData
} from "./controllers/admin.bi.controller.js";
import {
    getSettings,
    updateSettings,
    getAuditLogs,
} from "./controllers/admin.system.controller.js";
import {
    getAllDisputes,
    resolveDispute
} from "./controllers/admin.dispute.controller.js";
import {
    getAdvertisementPackages,
    createAdvertisementPackage,
    updateAdvertisementPackage,
} from "./controllers/admin.ads.controller.js";
import {
    getFinanceStats,
    updatePlatformFee,
    getPlatformFees,
    deletePlatformFee,
    getWithdrawals,
    approveWithdrawal,
    rejectWithdrawal,
    getUserTransactions,
    getOrgTransactions
} from "./controllers/admin.finance.controller.js";
import { getAllOrders, cancelOrderGlobal, getOrderById } from "./controllers/admin.order.controller.js";
import { verifyToken, isAdmin } from "../../middleware/middleware.js";
import { uploadCloud, uploadVenue } from "../../middleware/upload.middleware.js";

const router = express.Router();


router.use(verifyToken, isAdmin);

router.get("/advertisements/packages", getAdvertisementPackages);
router.post("/advertisements/packages", createAdvertisementPackage);
router.put("/advertisements/packages/:id", updateAdvertisementPackage);

router.get("/vouchers", getSystemVouchers);
router.post("/vouchers", createSystemVoucher);
router.put("/vouchers/:id", updateSystemVoucher);

router.get("/users", getAllUsers);
router.get("/users/:userId/details", getUserDetails);
router.get("/users/:userId/tickets", getUserTickets);
router.get("/users/:userId/transactions", getUserWalletTransactions);
router.put("/users/:userId/lock", toggleLockUser);
router.post("/users/:userId/topup", adminTopupUser);

router.get("/organizer/requests", getOrganizerRequests);
router.post("/organizer/requests/:requestId/approve", approveOrganizerRequest);
router.post("/organizer/requests/:requestId/reject", rejectOrganizerRequest);
router.get("/organizers", getAllOrganizations);
router.get("/organizers/:orgId/details", getOrganizerDetails);
router.put("/organizers/:orgId/lock", toggleLockOrganization);

router.get("/events", getAllEvents);
router.get("/events/cancellations", getEventCancellationRequests);
router.get("/events/:eventId", getEventDetails);
router.get("/events/:eventId/orders", getEventOrders);
router.get("/events/:eventId/tickets", getEventTickets);
router.get("/events/:eventId/tickets/:ticketId", getEventTicketDetails);
router.post("/events/:eventId/approve", approveEvent);
router.post("/events/:eventId/force-cancel", forceCancelEvent);
router.post("/events/:eventId/cancellation/approve", approveEventCancellation);
router.post("/events/:eventId/cancellation/reject", rejectEventCancellation);
router.put("/events/:eventId/lock", toggleLockEvent);
router.post("/events/:eventId/toggle-resale", toggleEventResale);

router.post("/events/:eventId/orders/:orderId/cancel", cancelAndRefundOrder);

router.get("/resale", getResaleTransfers);
router.get("/resale/orders", getResaleOrders);
router.post("/resale/:transferId/cancel", cancelResaleTransfer);

router.get("/venues", getVenues);
router.get("/venues/:id", getVenueById);
router.post("/venues", uploadVenue.single("image"), createVenue);
router.put("/venues/:id", uploadVenue.single("image"), updateVenue);
router.delete("/venues/:id", deleteVenue);

router.get("/categories", getCategories);
router.post("/categories", createCategory);
router.put("/categories/:id", updateCategory);
router.delete("/categories/:id", deleteCategory);

router.get("/audit-logs", getAuditLogs);
router.get("/settings", getSettings);
router.put("/settings", updateSettings);
router.get("/dashboard/stats", getDashboardStats);

router.get("/disputes", getAllDisputes);
router.put("/disputes/:id/resolve", resolveDispute);

router.get("/bi/dashboard", getBiDashboard);
router.get("/bi/export", exportBiData);

router.get("/platform/fees", getPlatformFees);
router.put("/platform/fees", updatePlatformFee);
router.delete("/platform/fees/:id", deletePlatformFee);

router.get("/finances/stats", getFinanceStats);
router.get("/finances/withdrawals", getWithdrawals);
router.put("/finances/withdrawals/:id/approve", uploadCloud.single("proofImage"), approveWithdrawal);
router.put("/finances/withdrawals/:id/reject", rejectWithdrawal);
router.get("/finances/user-transactions", getUserTransactions);
router.get("/finances/org-transactions", getOrgTransactions);

router.get("/orders", getAllOrders);
router.get("/orders/:id", getOrderById);
router.post("/orders/:id/cancel", cancelOrderGlobal);

export default router;
