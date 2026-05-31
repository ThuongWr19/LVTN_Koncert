import express from "express";

import {
  signup,
  verifyOTP,
  resendOTP,
  signin,
  refreshToken,
  logout,
  forgotPassword,
  resetPassword,
} from "./auth.controller.js";

const router = express.Router();

router.post("/signup", signup);
router.post("/verifyOTP", verifyOTP);
router.post("/resendOTP", resendOTP);
router.post("/signin", signin);
router.post("/refreshToken", refreshToken);
router.post("/logout", logout);
router.post("/forgotPassword", forgotPassword);
router.post("/resetPassword", resetPassword);

export default router;
