import express from "express";
import {
    getOrgEvents,
    getEventDetail,
    createEvent,
    updateEvent,
    createTicketType,
    updateTicketType,
    deleteTicketType,
    unlockTicketType,
    getTicketTypes,
    configureSeating,
    getPromoCodes,
    createPromoCodes,
    updatePromoCode,
    deletePromoCode,
    getGuestList,
    addGuestVIP,
    importGuestList,
    issueGuestTicket,
    revokeGuestTicket,
    resendGuestTicket,
    deleteGuest,
    getEventDashboard,
    getEventAttendees,
    lockTicket,
    unlockTicket,
    publishEvent,
    cancelEventByBTC,
    mapTicketsToSections,
    assignEvent,
    removeAssignEvent,
    getAssignees,
    uploadDescriptionImage,
    deleteDraftEvent,
    getPublicPromoCodes,
    validatePromoCode,
    collectPromoCode,
    revokePublishRequest,
    updateGates,
    updateStaffAssignment,
    createDispute,
    checkPurchaseEligibility
} from "./event.controller.js";
import { role, checkEventPermission } from "../../middleware/role.js";
import { uploadEvent } from "../../middleware/upload.middleware.js";
import { verifyToken } from "../../middleware/middleware.js";

const router = express.Router();

router.get("/:id/check-eligibility", verifyToken, checkPurchaseEligibility);

router.get("/", verifyToken, role(["owner", "manager", "staff"]), getOrgEvents);
router.post("/upload-image", verifyToken, role(["owner", "manager"]), uploadEvent.single("image"), uploadDescriptionImage);
router.post("/", verifyToken, role(["owner", "manager"]), uploadEvent.fields([{ name: "image", maxCount: 1 }, { name: "seatmapImage", maxCount: 1 }]), createEvent);

router.get("/:eventId", verifyToken, checkEventPermission("staff"), getEventDetail);
router.put("/:eventId", verifyToken, checkEventPermission("manager"), uploadEvent.fields([{ name: "image", maxCount: 1 }, { name: "seatmapImage", maxCount: 1 }]), updateEvent);

router.post("/:eventId/ticket-types", verifyToken, checkEventPermission("manager"), createTicketType);
router.put("/:eventId/ticket-types/:ticketTypeId", verifyToken, checkEventPermission("manager"), updateTicketType);
router.delete("/:eventId/ticket-types/:ticketTypeId", verifyToken, checkEventPermission("manager"), deleteTicketType);
router.put("/:eventId/ticket-types/:ticketTypeId/unlock", verifyToken, checkEventPermission("manager"), unlockTicketType);
router.get("/ticket-types", getTicketTypes);

router.post(
    "/:eventId/seating",
    verifyToken,
    checkEventPermission("manager"),
    uploadEvent.single("backgroundImage"),
    configureSeating,
);

router.get("/:eventId/promo-codes", verifyToken, checkEventPermission("manager"), getPromoCodes);
router.post("/:eventId/promo-codes", verifyToken, checkEventPermission("manager"), createPromoCodes);
router.put("/:eventId/promo-codes/:promoId", verifyToken, checkEventPermission("manager"), updatePromoCode);
router.delete("/:eventId/promo-codes/:promoId", verifyToken, checkEventPermission("manager"), deletePromoCode);

router.get("/:eventId/promo-codes/public", getPublicPromoCodes);
router.post("/:eventId/promo-codes/validate", verifyToken, validatePromoCode);
router.post("/:eventId/promo-codes/collect", verifyToken, collectPromoCode);

router.get("/:eventId/guest-list", verifyToken, checkEventPermission("manager"), getGuestList);
router.post("/:eventId/guest-list", verifyToken, checkEventPermission("manager"), addGuestVIP);
router.post("/:eventId/guest-list/import", verifyToken, checkEventPermission("manager"), importGuestList);
router.post("/:eventId/guest-list/:guestId/issue", verifyToken, checkEventPermission("manager"), issueGuestTicket);
router.post("/:eventId/guest-list/:guestId/revoke", verifyToken, checkEventPermission("manager"), revokeGuestTicket);
router.post("/:eventId/guest-list/:guestId/resend", verifyToken, checkEventPermission("manager"), resendGuestTicket);
router.delete("/:eventId/guest-list/:guestId", verifyToken, checkEventPermission("manager"), deleteGuest);

router.get("/:eventId/dashboard", verifyToken, checkEventPermission("manager"), getEventDashboard);
router.get("/:eventId/attendees", verifyToken, checkEventPermission("manager"), getEventAttendees);
router.put("/:eventId/tickets/:ticketId/lock", verifyToken, checkEventPermission("manager"), lockTicket);
router.put("/:eventId/tickets/:ticketId/unlock", verifyToken, checkEventPermission("manager"), unlockTicket);

router.post("/:eventId/publish", verifyToken, checkEventPermission("owner"), publishEvent);
router.post("/:eventId/revoke-publish", verifyToken, checkEventPermission("owner"), revokePublishRequest);
router.post("/:eventId/cancel", verifyToken, checkEventPermission("owner"), cancelEventByBTC);
router.post("/:eventId/dispute", verifyToken, createDispute);
router.delete("/:eventId/draft", verifyToken, checkEventPermission("owner"), deleteDraftEvent);
router.post("/:eventId/seating/mapping", verifyToken, checkEventPermission("manager"), mapTicketsToSections);

router.get("/:eventId/assignees", verifyToken, checkEventPermission("manager"), getAssignees);
router.post("/:eventId/assign", verifyToken, checkEventPermission("owner"), assignEvent);
router.delete("/:eventId/assign/:userId", verifyToken, checkEventPermission("owner"), removeAssignEvent);

router.put("/:eventId/gates", verifyToken, checkEventPermission("manager"), updateGates);
router.put("/:eventId/staff-assignment", verifyToken, checkEventPermission("manager"), updateStaffAssignment);

export default router;
