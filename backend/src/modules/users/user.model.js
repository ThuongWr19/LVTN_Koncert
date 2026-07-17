import { ObjectId } from "mongodb";
import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    full_name: { type: String, required: true },
    avatarUrl: { type: String, default: "" },
    role: {
      type: String,
      enum: ["customer", "organizer", "admin"],
      default: "customer",
    },
    followedArtists: [{ type: mongoose.Schema.Types.ObjectId, ref: "Artist" }],
    phone: { type: String },
    status: {
      type: String,
      enum: ["active", "locked", "verification_pending"],
      default: "verification_pending",
    },
    isGuestAccount: { type: Boolean, default: false },
  },
  { timestamps: true },
);

const otpSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    otpCode: { type: String, required: true },
    type: { type: String, enum: ["verify_account", "reset_password"] },
    expires_at: { type: Date, required: true },
  },
  { timestamps: true },
);

export const User = mongoose.model("User", userSchema);
export const OTP = mongoose.model("OTP", otpSchema);
