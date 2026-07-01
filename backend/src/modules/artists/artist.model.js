import mongoose from "mongoose";

const artistSchema = new mongoose.Schema(
	{
		name: { type: String, required: true, unique: true },
		description: { type: String },
		imageUrl: String,
		status: { type: String, enum: ["pending", "approved", "rejected"], default: "approved" },
		requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: "Organization" },
		rejectionReason: { type: String }
	},
	{ timestamps: true },
);

export const Artist = mongoose.model("Artist", artistSchema);

const followArtistSchema = new mongoose.Schema(
	{
		userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
		artistId: { type: mongoose.Schema.Types.ObjectId, ref: "Artist", required: true },
	},
	{ timestamps: true },
);
followArtistSchema.index({ userId: 1, artistId: 1 }, { unique: true });
export const FollowArtist = mongoose.model("FollowArtist", followArtistSchema);
