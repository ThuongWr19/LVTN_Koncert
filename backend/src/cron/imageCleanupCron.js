import { v2 as cloudinary } from "cloudinary";
import { TempAsset } from "../modules/events/tempAsset.model.js";

// Đảm bảo cấu hình cloudinary
cloudinary.config({
	cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
	api_key: process.env.CLOUDINARY_API_KEY,
	api_secret: process.env.CLOUDINARY_API_SECRET,
});

export const startImageCleanupCronJob = () => {
    // Chạy mỗi 12 tiếng (12 * 60 * 60 * 1000 ms = 43200000 ms)
    const cleanupInterval = 12 * 60 * 60 * 1000;
    
    setInterval(async () => {
        try {
            // Ngưỡng 24h trước (những ảnh upload cách đây hơn 24h mà chưa được xoá khỏi TempAsset)
            const expireThreshold = new Date(Date.now() - 24 * 60 * 60 * 1000);

            const expiredAssets = await TempAsset.find({ createdAt: { $lt: expireThreshold } });

            if (expiredAssets.length > 0) {
                console.log(`[CronJob] Tìm thấy ${expiredAssets.length} ảnh rác (Orphaned Assets) trên Cloudinary. Đang dọn dẹp...`);

                for (const asset of expiredAssets) {
                    try {
                        // Xoá trên Cloudinary
                        await cloudinary.uploader.destroy(asset.publicId);
                        // Xoá record trong Database
                        await TempAsset.findByIdAndDelete(asset._id);
                    } catch (err) {
                        console.error(`[CronJob] Lỗi khi xoá ảnh có publicId ${asset.publicId}:`, err);
                    }
                }
                console.log(`[CronJob] Đã dọn dẹp xong ảnh rác.`);
            }
        } catch (error) {
            console.error("[CronJob] Lỗi trong quá trình quét ảnh rác:", error);
        }
    }, cleanupInterval);
};
