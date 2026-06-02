import mongoose from "mongoose";
const auditLogSchema = new mongoose.Schema(
	{
		actor_id: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
		action: { type: String, required: true },
		target_type: { type: String, required: true },
		target_id: { type: mongoose.Schema.Types.ObjectId, required: true },
		reason: { type: String },
		details: { type: mongoose.Schema.Types.Mixed },
	},
	{ timestamps: { createdAt: "created_at", updateAt: false } },
);

const venueSchema = new mongoose.Schema(
	{
		name: { type: String, required: true },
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
export const Category = mongoose.model("Category", venueSchema);
export const Venue = mongoose.model("Venue", venueSchema);
export const AuditLog = mongoose.model("Auditlog", auditLogSchema);
