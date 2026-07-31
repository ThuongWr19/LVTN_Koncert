import { TicketTransfer, Ticket, TicketHistory } from "../modules/tickets/ticket.model.js";
import { User } from "../modules/users/user.model.js";
import { sendTicketGiftResultEmail } from "../utils/utils.js";

export const startTransferCronJob = () => {
    setInterval(
        async () => {
            try {
                const transferExpireThreshold = new Date(Date.now() - 48 * 60 * 60 * 1000);

                const expiredTransfers = await TicketTransfer.find({
                    status: "pending",
                    createdAt: { $lt: transferExpireThreshold },
                });

                if (expiredTransfers.length > 0) {
                    console.log(
                        `[CronJob - Transfer] Tìm thấy ${expiredTransfers.length} yêu cầu tặng vé quá hạn 48h. Đang hoàn lại...`,
                    );
                    for (const transfer of expiredTransfers) {
                        transfer.status = "expired";
                        await transfer.save();

                        const ticket = await Ticket.findById(transfer.ticketId).populate("eventId", "name");
                        if (ticket) {
                            ticket.status = "active";
                            await ticket.save();

                            await TicketHistory.create({
                                ticketId: ticket._id,
                                action: "expired",
                                performedBy: transfer.fromUserId,
                                reason: `Lời mời tặng vé tự động hết hạn (48h) và được hoàn lại.`,
                            });

                            const fromUser = await User.findById(transfer.fromUserId);
                            const toUser = await User.findById(transfer.toUserId);

                            if (fromUser && toUser) {
                                await sendTicketGiftResultEmail(
                                    fromUser.email,
                                    toUser.email,
                                    fromUser.full_name,
                                    toUser.full_name,
                                    ticket.eventId?.name || "Sự kiện",
                                    "expired",
                                );
                            }
                        }
                    }
                }
            } catch (error) {
                console.error("[CronJob - Transfer] Lỗi khi xử lý tặng vé quá hạn:", error);
            }
        },
        60 * 60 * 1000,
    );
};
