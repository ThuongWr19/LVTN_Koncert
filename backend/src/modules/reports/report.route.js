import express from "express";
import { submitReport, getAdminReports, updateReportStatus } from "./report.controller.js";
import { verifyToken, isAdmin } from "../../middleware/middleware.js";

const router = express.Router();

router.post("/", verifyToken, submitReport);

router.get("/admin", verifyToken, isAdmin, getAdminReports);
router.patch("/admin/:id/status", verifyToken, isAdmin, updateReportStatus);

export default router;
