export const initCronJobs = () => {
    // Run every hour (3600000 ms)
    setInterval(async () => {
        console.log("[CronJob] Bắt đầu quét các sự kiện quảng cáo hết hạn...");
        try {
            const { Event } = await import("../modules/events/event.model.js");
            
            const now = new Date();
            const result = await Event.updateMany(
                { isFeatured: true, featuredUntil: { $lt: now } },
                { $set: { isFeatured: false, featuredUntil: null } }
            );

            if (result.modifiedCount > 0) {
                console.log(`[CronJob] Đã hạ cờ quảng cáo của ${result.modifiedCount} sự kiện.`);
            }
        } catch (error) {
            console.error("[CronJob] Lỗi quét sự kiện quảng cáo:", error);
        }
    }, 60 * 60 * 1000);

    console.log("CronJobs initialized.");
};
