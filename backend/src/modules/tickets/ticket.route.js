import express from "express";
import {
    getMyTickets,
    mockBuyTicket,
    getTicketDetail,
    requestCancelTicket,
    giftTicket,
    acceptTransfer,
    rejectTransfer,
    checkinTicket,
    listTicketForResale,
    getResaleTickets,
    buyResaleTicket,
    revokeTransfer,
    estimateResaleFee,
    getResaleTicketDetail,
    exportTicketPdf,
    getTicketHistory
} from "./ticket.controller.js";
import { verifyToken, isAdmin } from "../../middleware/middleware.js";

const router = express.Router();

router.get("/my-tickets", verifyToken, getMyTickets);
router.post("/mock-buy", verifyToken, mockBuyTicket);
router.get("/:ticketId", verifyToken, getTicketDetail);
router.get("/:ticketId/history", verifyToken, isAdmin, getTicketHistory);
router.get("/:ticketId/export", verifyToken, exportTicketPdf);
router.post("/:ticketId/cancel-request", verifyToken, requestCancelTicket);
router.post("/:ticketId/transfer/gift", verifyToken, giftTicket);
router.post("/transfers/:transferId/accept", verifyToken, acceptTransfer);
router.post("/transfers/:transferId/reject", verifyToken, rejectTransfer);
router.post("/check-in", verifyToken, checkinTicket);

router.get("/resale/market", getResaleTickets);
router.post("/:ticketId/resale", verifyToken, listTicketForResale);
router.post("/resale/:transferId/buy", verifyToken, buyResaleTicket);

router.post("/:ticketId/revoke-transfer", verifyToken, revokeTransfer);
router.post("/resale/estimate-fee", verifyToken, estimateResaleFee);
router.get("/resale/market/:transferId", getResaleTicketDetail);

export default router;
