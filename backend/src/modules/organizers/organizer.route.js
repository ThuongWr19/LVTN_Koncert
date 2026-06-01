import express from "express";
import { becomOrganizer, getMyOrgInfo, updateMyOrganization, configBankAccount, getOrgMember, inviteStaff, revokeStaff, changeStaffRole } from "./organizer.controller.js";
import { role } from "../../middleware/role.js";

const router = express.Router();

router.post("/become", becomOrganizer);

router.get("/my-org", role(["owner", "manager", "staff"]), getMyOrgInfo);
router.put("/my-org", role(["owner"]), updateMyOrganization);
router.put("/my-org/bank-account", role(["owner"]), configBankAccount);

router.get("/my-org/members", role(["owner", "manager"]), getOrgMembers);
router.post("/my-org/members/invite", role(["owner"]), inviteStaff);
router.delete("/my-org/members/:userId/revoke", role(["owner"]), revokeStaff);
router.put("/my-org/members/:userId/role", role(["owner"]), changeStaffRole);

export default router;
