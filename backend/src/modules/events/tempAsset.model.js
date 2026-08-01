import mongoose from "mongoose";

const tempAssetSchema = new mongoose.Schema(
    {
        url: {
            type: String,
            required: true,
        },
        publicId: {
            type: String,
            required: true,
        },
        uploader: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
        }
    },
    { timestamps: true }
);

tempAssetSchema.index({ createdAt: 1 });

export const TempAsset = mongoose.model("TempAsset", tempAssetSchema);
