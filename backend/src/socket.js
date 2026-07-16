import { Seat } from "./modules/events/event.model.js";

const heldSeatsMap = new Map();
export const setupSocketHandlers = (io) => {
    io.on("connection", (socket) => {
        socket.on("hold_seat", async (data) => {
            const { seatId, eventId, dbSeatId, userId } = data;

            if (dbSeatId) {
                try {
                    const updatedSeat = await Seat.findOneAndUpdate(
                        { _id: dbSeatId, status: "available" },
                        { status: "held", heldExpiresAt: new Date(Date.now() + 1 * 60000), heldBy: userId || null }, // Khoá 1 phút
                        { returnDocument: "after" },
                    );

                    if (updatedSeat) {
                        const userSeats = heldSeatsMap.get(socket.id) || [];
                        userSeats.push({ dbSeatId, seatId, eventId });
                        heldSeatsMap.set(socket.id, userSeats);
                        socket.broadcast.emit("seat_status_changed", { seatId, eventId, status: "held" });
                        socket.emit("hold_success", { seatId });
                    } else {
                        socket.emit("hold_failed", {
                            seatId,
                            message: "Ghế này vừa có người nhanh tay hơn chọn mất rồi!",
                        });
                    }
                } catch (error) {
                    console.error("Error holding seat:", error);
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
                    io.emit("seat_status_changed", { seatId, eventId, status: "available" });
                } catch (error) {
                    console.error("Error releasing seat:", error);
                }
            }
        });

        socket.on("confirm_checkout", () => {
            heldSeatsMap.delete(socket.id);
        });

        socket.on("disconnect", async () => {
            const userSeats = heldSeatsMap.get(socket.id);

            if (userSeats && userSeats.length > 0) {
                for (const seat of userSeats) {
                    try {
                        await Seat.updateOne(
                            { _id: seat.dbSeatId, status: "held" },
                            { status: "available", heldExpiresAt: null, heldBy: null },
                        );

                        io.emit("seat_status_changed", {
                            seatId: seat.seatId,
                            eventId: seat.eventId,
                            status: "available",
                        });
                    } catch (error) {
                        console.error("Auto-release error:", error);
                    }
                }

                heldSeatsMap.delete(socket.id);
            }
        });
    });
};
