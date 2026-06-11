import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
	{
		userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
		title: { type: String, required: true },
		content: { type: String, required: true },
		type: { type: String, enum: ["system", "event", "ticket", "organizer"], default: "system" },
		isRead: { type: Boolean, default: false },
		metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
	},
	{ timestamps: true },
);

export const Notification = mongoose.model("Notification", notificationSchema);
