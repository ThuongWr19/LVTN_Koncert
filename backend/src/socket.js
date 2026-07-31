import { Seat } from "./modules/events/event.model.js";
import { SystemSetting } from "./modules/admin/admin.model.js";

const heldSeatsMap = new Map();
export const setupSocketHandlers = (io) => {
    io.on("connection", (socket) => {
        socket.on("hold_seat", async (data) => {
            const { seatId, eventId, dbSeatId, userId } = data;

            if (dbSeatId) {
                try {
                    const setting = await SystemSetting.findOne();
                    const holdTime = setting?.ticketHoldTime || 10;

                    const updatedSeat = await Seat.findOneAndUpdate(
                        { _id: dbSeatId, status: "available" },
                        { status: "held", heldExpiresAt: new Date(Date.now() + holdTime * 60000), heldBy: userId || null },
                        { returnDocument: "after" },
                    );

                    if (updatedSeat) {
                        const userSeats = heldSeatsMap.get(socket.id) || [];
                        userSeats.push({ dbSeatId, seatId, eventId });
                        heldSeatsMap.set(socket.id, userSeats);
                        // Broadcast cho các client khác kèm heldBy để họ render đúng màu vàng
                        socket.broadcast.emit("seat_status_changed", { seatId, eventId, status: "held", heldBy: userId });
                        // Gửi success cho chính client vừa hold, kèm heldBy
                        socket.emit("hold_success", { seatId, heldBy: userId });
                    } else {
                        // Ghế đã bị người khác giữ hoặc không còn available
                        const currentSeat = await Seat.findById(dbSeatId).lean();
                        const msg = currentSeat?.status === "sold" || currentSeat?.status === "locked"
                            ? "Ghế này đã được bán."
                            : "Ghế này vừa có người nhanh tay hơn chọn mất rồi!";
                        socket.emit("hold_failed", { seatId, message: msg });
                    }
                } catch (error) {
                    console.error("Error holding seat:", error);
                    socket.emit("hold_failed", { seatId, message: "Lỗi hệ thống khi giữ ghế." });
                }
            }
        });

        socket.on("release_seat", async (data) => {
            const { seatId, eventId, dbSeatId } = data;
            if (dbSeatId) {
                try {
                    await Seat.updateOne(
                        { _id: dbSeatId, status: "held" },
                        { status: "available", heldExpiresAt: null, heldBy: null },
                    );
                    const userSeats = heldSeatsMap.get(socket.id);
                    if (userSeats) {
                        const newSeats = userSeats.filter((s) => s.dbSeatId !== dbSeatId);
                        heldSeatsMap.set(socket.id, newSeats);
                    }
                    // Broadcast kèm heldBy: null để client biết ghế đã được nhả
                    io.emit("seat_status_changed", { seatId, eventId, status: "available", heldBy: null });
                } catch (error) {
                    console.error("Error releasing seat:", error);
                }
            }
        });

        socket.on("confirm_checkout", () => {
            // User đã thanh toán thành công, xoá khỏi tracking map
            heldSeatsMap.delete(socket.id);
        });

        socket.on("disconnect", () => {
            // KHÔNG tự động nhả ghế khi disconnect.
            // Lý do: User có thể chỉ đang navigate sang trang checkout,
            // việc nhả ghế sẽ do seatCron xử lý sau khi heldExpiresAt hết hạn (10 phút).
            // Khi user đóng tab hoàn toàn, cron job cũng sẽ dọn sạch sau interval tiếp theo.
            heldSeatsMap.delete(socket.id);
        });
    });
};
