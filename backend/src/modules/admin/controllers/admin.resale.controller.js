import { TicketTransfer, Ticket, TicketHistory } from "../../tickets/ticket.model.js";
import { ResaleOrder } from "../../orders/order.model.js";
import { Event } from "../../events/event.model.js";
import { User } from "../../users/user.model.js";

// [GET] /api/admin/resale
export const getResaleTransfers = async (req, res) => {
    try {
        const { status, eventId, page = 1, limit = 20, sort = "-createdAt" } = req.query;
        
        let query = { transferType: "resale" };
        if (status) query.status = status;
        
        // Cần populate thông tin để lọc theo eventId nếu cần thiết. 
        if (eventId) {
            const tickets = await Ticket.find({ eventId }).select("_id");
            const ticketIds = tickets.map(t => t._id);
            query.ticketId = { $in: ticketIds };
        }

        const skip = (page - 1) * limit;

        const transfers = await TicketTransfer.find(query)
            .sort(sort)
            .skip(skip)
            .limit(parseInt(limit))
            .populate({
                path: "ticketId",
                populate: [
                    { path: "eventId", select: "name imageUrl startDate" },
                    { path: "ticketTypeId", select: "name price" }
                ]
            })
            .populate("fromUserId", "fullName email")
            .populate("toUserId", "fullName email")
            .populate("lockedByOrderId");

        const total = await TicketTransfer.countDocuments(query);

        res.status(200).json({
            success: true,
            data: transfers,
            pagination: {
                total,
                page: parseInt(page),
                limit: parseInt(limit),
                totalPages: Math.ceil(total / limit),
            },
        });
    } catch (error) {
        console.error("Lỗi getResaleTransfers:", error);
        res.status(500).json({ success: false, message: "Lỗi máy chủ" });
    }
};

// [GET] /api/admin/resale/orders
export const getResaleOrders = async (req, res) => {
    try {
        const { status, page = 1, limit = 20, sort = "-createdAt" } = req.query;
        
        let query = {};
        if (status) query.status = status;
        
        const skip = (page - 1) * limit;

        const orders = await ResaleOrder.find(query)
            .sort(sort)
            .skip(skip)
            .limit(parseInt(limit))
            .populate("buyerId", "fullName email")
            .populate({
                path: "ticketTransferId",
                populate: [
                    { path: "fromUserId", select: "fullName email" },
                    { 
                        path: "ticketId", 
                        populate: { path: "eventId", select: "name imageUrl" }
                    }
                ]
            });

        const total = await ResaleOrder.countDocuments(query);

        res.status(200).json({
            success: true,
            data: orders,
            pagination: {
                total,
                page: parseInt(page),
                limit: parseInt(limit),
                totalPages: Math.ceil(total / limit),
            },
        });
    } catch (error) {
        console.error("Lỗi getResaleOrders:", error);
        res.status(500).json({ success: false, message: "Lỗi máy chủ" });
    }
};

// [POST] /api/admin/resale/:transferId/cancel
export const cancelResaleTransfer = async (req, res) => {
    try {
        const { transferId } = req.params;
        const { reason } = req.body;
        const adminId = req.userId;

        const transfer = await TicketTransfer.findById(transferId).populate("ticketId");

        if (!transfer || transfer.transferType !== "resale") {
            return res.status(404).json({ success: false, message: "Không tìm thấy giao dịch resale." });
        }

        if (transfer.status !== "pending") {
            return res.status(400).json({ success: false, message: "Chỉ có thể huỷ giao dịch đang chờ bán." });
        }

        transfer.status = "cancelled";
        transfer.completedAt = new Date();
        await transfer.save();

        const ticket = await Ticket.findById(transfer.ticketId);
        if (ticket) {
            ticket.status = "active";
            await ticket.save();

            const history = new TicketHistory({
                ticketId: ticket._id,
                action: "cancelled",
                performedBy: adminId,
                reason: `Admin gỡ khỏi sàn: ${reason || "Vi phạm quy định"}`,
            });
            await history.save();
        }

        res.status(200).json({ success: true, message: "Đã gỡ vé khỏi sàn thành công." });
    } catch (error) {
        console.error("Lỗi cancelResaleTransfer:", error);
        res.status(500).json({ success: false, message: "Lỗi máy chủ" });
    }
};
