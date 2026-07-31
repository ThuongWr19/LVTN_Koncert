import { Seat, Row, Section, SeatingChart } from "../modules/events/event.model.js";

export const startSeatCronJob = () => {
    setInterval(async () => {
        try {
            const expiredHeldSeats = await Seat.find({ status: "held", heldExpiresAt: { $lt: new Date() } });

            if (expiredHeldSeats.length > 0) {
                const expiredSeatIds = expiredHeldSeats.map((s) => s._id);
                const rowIds = [...new Set(expiredHeldSeats.map((s) => s.rowId))];

                const rows = await Row.find({ _id: { $in: rowIds } });
                const sectionIds = [...new Set(rows.map((r) => r.sectionId))];

                const sections = await Section.find({ _id: { $in: sectionIds } });
                const chartIds = [...new Set(sections.map((s) => s.chartId))];

                const charts = await SeatingChart.find({ _id: { $in: chartIds } });
                const affectedEventIds = [...new Set(charts.map((c) => c.eventId?.toString()).filter(Boolean))];

                await Seat.updateMany(
                    { _id: { $in: expiredSeatIds } },
                    { $set: { status: "available", heldExpiresAt: null, heldBy: null } },
                );

                console.log(
                    `[CronJob - Seat] Đã dọn dẹp ${expiredSeatIds.length} ghế bị 'treo' quá hạn chưa thanh toán.`,
                );

                if (global.io) {
                    for (const eId of affectedEventIds) {
                        global.io.emit("force_refresh_seats", { eventId: eId });
                    }
                }
            }
        } catch (error) {
            console.error("[CronJob - Seat] Lỗi khi xử lý ghế quá hạn:", error);
        }
    }, 15 * 1000);
};
