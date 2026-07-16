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

export const TempAsset = mongoose.model("TempAsset", tempAssetSchema);
