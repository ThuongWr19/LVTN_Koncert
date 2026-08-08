import express from "express";
import { submitReport, getAdminReports, updateReportStatus } from "./report.controller.js";
import { verifyToken, isAdmin } from "../../middleware/middleware.js";

const router = express.Router();

// Customer route
router.post("/", verifyToken, submitReport);

// Admin routes
router.get("/admin", verifyToken, isAdmin, getAdminReports);
router.patch("/admin/:id/status", verifyToken, isAdmin, updateReportStatus);

export default router;
