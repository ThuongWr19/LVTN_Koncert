import mongoose from "mongoose";
const auditLogSchema = new mongoose.Schema(
	{
		actor_id: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
		action: { type: String, required: true },
		target_type: { type: String, required: true },
		target_id: { type: mongoose.Schema.Types.ObjectId, required: true },
		reason: { type: String },
		severity: { type: String, enum: ["info", "warning", "critical"], default: "info" },
		details: { type: mongoose.Schema.Types.Mixed },
	},
	{ timestamps: { createdAt: "created_at", updatedAt: false } },
);

const venueSchema = new mongoose.Schema(
	{
		name: { type: String, required: true },
		category: { type: mongoose.Schema.Types.ObjectId, ref: "Category" },
		address: { type: String, required: true },
		city: { type: String, required: true },
		latitude: { type: Number },
		longitude: { type: Number },
		capacity: { type: Number },
		facilities: { type: mongoose.Schema.Types.Mixed },
		imageUrl: { type: String },
	},
	{ timestamps: true },
);

const categorySchema = new mongoose.Schema(
	{
		name: { type: String, required: true },
	},
	{ timestamps: true },
);

const systemSettingSchema = new mongoose.Schema(
  {
    ticketHoldTime: { type: Number, default: 10, min: 5, max: 30 },
    maintenanceMode: { type: Boolean, default: false },
    platformFee: { type: Number, default: 5, min: 0, max: 100 },
    minWithdrawalAmount: { type: Number, default: 500000 },
    supportEmail: { type: String, default: "support@koncert.com" },
    hotline: { type: String, default: "1900 1234" }
  },
  { timestamps: true }
);

export const Category = mongoose.model("Category", categorySchema);
export const Venue = mongoose.model("Venue", venueSchema);
export const AuditLog = mongoose.model("Auditlog", auditLogSchema);
export const SystemSetting = mongoose.model("SystemSetting", systemSettingSchema);
