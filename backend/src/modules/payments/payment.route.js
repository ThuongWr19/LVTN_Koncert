import express from "express";
import { sepayWebhook } from "./payment.controller.js";

const router = express.Router();

router.post(
    "/sepay-webhook",
    express.raw({ type: "application/json" }),
    (req, res, next) => {
        try {
            req.rawBody = req.body.toString();
            req.body = JSON.parse(req.rawBody);
            next();
        } catch (error) {
            return res.status(400).json({ success: false, message: "Invalid JSON payload" });
        }
    },
    sepayWebhook,
);

export default router;
