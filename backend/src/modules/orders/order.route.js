import express from "express";
import { verifyToken } from "../../middleware/middleware.js";
import { createOrder, getOrderStatus, getOrderDetail, cancelOrder, getMyOrders, exportInvoicePdf } from "./order.controller.js";

const router = express.Router();

router.post("/create", verifyToken, createOrder);
router.get("/my-orders", verifyToken, getMyOrders);
router.get("/:orderId/status", verifyToken, getOrderStatus);
router.get("/:orderId", verifyToken, getOrderDetail);
router.get("/:orderId/invoice", verifyToken, exportInvoicePdf);
router.post("/:orderId/cancel", verifyToken, cancelOrder);

export default router;
