import express from "express";
import { getMyTickets, mockBuyTicket, getTicketDetail, requestCancelTicket, giftTicket, acceptTransfer, rejectTransfer } from "./ticket.controller.js";
import { verifyToken } from "../../middleware/middleware.js";

const router = express.Router();

router.get("/my-tickets", verifyToken, getMyTickets);
router.post("/mock-buy", verifyToken, mockBuyTicket);
router.get("/:ticketId", verifyToken, getTicketDetail);
router.post("/:ticketId/cancel-request", verifyToken, requestCancelTicket);
router.post("/:ticketId/transfer/gift", verifyToken, giftTicket);
router.post("/transfers/:transferId/accept", verifyToken, acceptTransfer);
router.post("/transfers/:transferId/reject", verifyToken, rejectTransfer);

export default router;
