import express from "express";
import { getAvailableVouchers, validateSystemVoucher } from "./voucher.controller.js";
import { verifyToken } from "../../middleware/middleware.js";

const router = express.Router();

router.get("/", verifyToken, getAvailableVouchers);
router.post("/validate", verifyToken, validateSystemVoucher);

export default router;
