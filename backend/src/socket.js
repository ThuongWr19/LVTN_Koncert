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

                        socket.broadcast.emit("seat_status_changed", { seatId, eventId, status: "held", heldBy: userId });
                        socket.emit("hold_success", { seatId, heldBy: userId });
                    } else {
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
                    io.emit("seat_status_changed", { seatId, eventId, status: "available", heldBy: null });
                } catch (error) {
                    console.error("Error releasing seat:", error);
                }
            }
        });

        socket.on("join_user", (userId) => {
            if (userId) {
                console.log(`[Socket] User ${userId} joined their room (socket.id: ${socket.id})`);
                socket.join(userId.toString());
            } else {
                console.log(`[Socket] join_user called without userId`);
            }
        });

        socket.on("confirm_checkout", () => {
            heldSeatsMap.delete(socket.id);
        });

        socket.on("disconnect", () => {
            heldSeatsMap.delete(socket.id);
        });
    });
};
