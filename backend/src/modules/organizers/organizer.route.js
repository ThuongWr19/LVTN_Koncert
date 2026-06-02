import express from "express";
import { becomOrganizer, getMyOrgInfo, updateMyOrganization, configBankAccount, getOrgMembers, inviteStaff, revokeStaff, changeStaffRole } from "./organizer.controller.js";
import { role } from "../../middleware/role.js";
import { uploadOrg } from "../../middleware/upload.middleware.js";
import { verifyToken } from "../../middleware/middleware.js";

const router = express.Router();

router.post("/become", verifyToken, uploadOrg.array("document", 5), becomOrganizer);

router.get("/my-org", verifyToken, role(["owner", "manager", "staff"]), getMyOrgInfo);
router.put("/my-org", verifyToken, role(["owner"]), uploadOrg.single("logo"), updateMyOrganization);
router.put("/my-org/bank-account", verifyToken, role(["owner"]), configBankAccount);

router.get("/my-org/members", verifyToken, role(["owner", "manager"]), getOrgMembers);
router.post("/my-org/members", verifyToken, role(["owner"]), inviteStaff);
router.delete("/my-org/members/:userId/revoke", verifyToken, role(["owner"]), revokeStaff);
router.put("/my-org/members/:userId/role", verifyToken, role(["owner"]), changeStaffRole);

export default router;
