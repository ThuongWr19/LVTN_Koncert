import express from "express";
import { becomOrganizer, getMyOrgInfo, updateMyOrganization, configBankAccount, getOrgMembers, inviteStaff, revokeStaff, changeStaffRole, acceptInvite, rejectInvite, leaveOrganization, getAssignedEvents, assignEventsToStaff, getOrganizerDashboardStats } from "./organizer.controller.js";
import { getWalletInfo, createWithdrawalRequest, updateBankInfo, getWithdrawalRequests, createTopupRequest, getTopupStatus, getWalletTransactions } from "./wallet.controller.js";
import { getAvailableAdvertisementPackages, createAdvertisementOrder, getEventAdvertisementOrders, cancelAdvertisementOrder } from "./advertisement.controller.js";
import { role } from "../../middleware/role.js";
import { uploadOrg } from "../../middleware/upload.middleware.js";
import { verifyToken } from "../../middleware/middleware.js";

const router = express.Router();

router.post("/become", verifyToken, uploadOrg.array("document", 5), becomOrganizer);

router.get("/dashboard/stats", verifyToken, role(["owner", "manager", "staff"]), getOrganizerDashboardStats);

router.get("/my-org", verifyToken, role(["owner", "manager", "staff"]), getMyOrgInfo);
router.put("/my-org", verifyToken, role(["owner"]), uploadOrg.single("logo"), updateMyOrganization);
router.put("/my-org/bank-account", verifyToken, role(["owner"]), configBankAccount);

router.get("/my-org/wallet", verifyToken, role(["owner"]), getWalletInfo);
router.get("/my-org/wallet/transactions", verifyToken, role(["owner"]), getWalletTransactions);
router.post("/my-org/wallet/withdraw", verifyToken, role(["owner"]), createWithdrawalRequest);
router.put("/my-org/wallet/bank-info", verifyToken, role(["owner"]), updateBankInfo);
router.get("/my-org/wallet/withdrawals", verifyToken, role(["owner"]), getWithdrawalRequests);
router.post("/my-org/wallet/topup", verifyToken, role(["owner"]), createTopupRequest);
router.get("/my-org/wallet/topup/:topupId/status", verifyToken, role(["owner", "manager", "staff"]), getTopupStatus);

router.get("/my-org/members", verifyToken, role(["owner", "manager"]), getOrgMembers);
router.post("/my-org/members", verifyToken, role(["owner", "manager"]), inviteStaff);
router.delete("/my-org/members/:userId/revoke", verifyToken, role(["owner"]), revokeStaff);
router.put("/my-org/members/:userId/role", verifyToken, role(["owner"]), changeStaffRole);
router.get("/my-org/members/:userId/events", verifyToken, role(["owner", "manager"]), getAssignedEvents);
router.put("/my-org/members/:userId/events", verifyToken, role(["owner"]), assignEventsToStaff);
router.delete("/my-org/leave", verifyToken, role(["manager", "staff"]), leaveOrganization);

router.put("/invites/:orgId/accept", verifyToken, acceptInvite);
router.put("/invites/:orgId/reject", verifyToken, rejectInvite);

// Advertisement Routes
router.get("/advertisements/packages", verifyToken, getAvailableAdvertisementPackages);
router.post("/advertisements/orders", verifyToken, createAdvertisementOrder);
router.get("/advertisements/orders/:eventId", verifyToken, getEventAdvertisementOrders);
router.post("/advertisements/orders/:orderId/cancel", verifyToken, cancelAdvertisementOrder);

export default router;
