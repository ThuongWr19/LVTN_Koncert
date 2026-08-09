import express from "express";
import { getMe, updateMe, changePassword, toggleFollowArtist, checkFollowArtist, getFollowedArtists, toggleFollowOrganization, checkFollowOrganization, getFollowedOrganizations, addEventReview, getMyEventReview, getWallet, updateBankInfo, requestWithdrawal, topupWallet } from "./user.controller.js";
import { verifyToken } from "../../middleware/middleware.js";
import { uploadCloud } from "../../middleware/upload.middleware.js";

const router = express.Router();
router.get("/me", verifyToken, getMe);
router.put("/me", verifyToken, uploadCloud.single("avatar"), updateMe);
router.post("/me/change-password", verifyToken, changePassword);

router.post("/artists/:id/follow", verifyToken, toggleFollowArtist);
router.get("/artists/:id/follow", verifyToken, checkFollowArtist);
router.get("/artists/following", verifyToken, getFollowedArtists);

router.post("/organizers/:id/follow", verifyToken, toggleFollowOrganization);
router.get("/organizers/:id/follow", verifyToken, checkFollowOrganization);
router.get("/organizers/following", verifyToken, getFollowedOrganizations);

router.post("/events/:eventId/reviews", verifyToken, addEventReview);
router.get("/events/:eventId/reviews/me", verifyToken, getMyEventReview);

router.get("/wallet", verifyToken, getWallet);
router.put("/wallet/bank", verifyToken, updateBankInfo);
router.post("/wallet/withdraw", verifyToken, requestWithdrawal);
router.post("/wallet/topup", verifyToken, topupWallet);

export default router;
