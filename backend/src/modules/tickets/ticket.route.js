import express from "express";
import { getMyTickets, mockBuyTicket, getTicketDetail, requestCancelTicket, giftTicket } from "./ticket.controller.js";
import { verifyToken } from "../../middleware/middleware.js";

const router = express.Router();

router.get("/my-tickets", verifyToken, getMyTickets);
router.post("/mock-buy", verifyToken, mockBuyTicket);
router.get("/:ticketId", verifyToken, getTicketDetail);
router.post("/:ticketId/cancel-request", verifyToken, requestCancelTicket);
router.post("/:ticketId/transfer/gift", verifyToken, giftTicket);

export default router;
