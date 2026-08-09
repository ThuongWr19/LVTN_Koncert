import { User } from "../../users/user.model.js";
import { Event } from "../../events/event.model.js";
import { Order, ResaleOrder } from "../../orders/order.model.js";
import { Organization, OrganizerRequest } from "../../organizers/organizer.model.js";
import { Venue } from "../admin.model.js";
import { AdvertisementOrder } from "../../organizers/advertisement.model.js";
import { WithdrawalRequest } from "../../payments/payment.model.js";

// [GET] /api/admin/dashboard/stats - Lấy số liệu thống kê tổng quan
export const getDashboardStats = async (req, res) => {
    try {
        const totalUsers = await User.countDocuments();
        const customersCount = await User.countDocuments({ role: "customer" });
        const organizersCount = await User.countDocuments({ role: "organizer" });
        const adminsCount = Math.max(0, totalUsers - customersCount - organizersCount);

        const totalEvents = await Event.countDocuments();
        const pendingEvents = await Event.countDocuments({ status: "pending" });
        const publishedEvents = await Event.countDocuments({ status: "published" });
        const lockedEvents = await Event.countDocuments({ status: "locked" });

        const totalOrganizations = await Organization.countDocuments({ status: "approved" });
        const pendingOrganizerRequests = await OrganizerRequest.countDocuments({ status: "pending" });

        const totalVenues = await Venue.countDocuments();

        const sixMonthsAgo = new Date();
        sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
        sixMonthsAgo.setDate(1);
        sixMonthsAgo.setHours(0, 0, 0, 0);

        const currentMonthStart = new Date();
        currentMonthStart.setDate(1);
        currentMonthStart.setHours(0, 0, 0, 0);

        const previousMonthStart = new Date(currentMonthStart);
        previousMonthStart.setMonth(previousMonthStart.getMonth() - 1);

        const newUsersThisMonth = await User.countDocuments({ createdAt: { $gte: currentMonthStart } });
        const newEventsThisMonth = await Event.countDocuments({ createdAt: { $gte: currentMonthStart } });

        const revenueStats = await Order.aggregate([
            { $match: { status: "completed", createdAt: { $gte: sixMonthsAgo } } },
            { $lookup: { from: "orderitems", localField: "_id", foreignField: "orderId", as: "orderItems" } },
            {
                $group: {
                    _id: { year: { $year: "$createdAt" }, month: { $month: "$createdAt" } },
                    gmv: { 
                        $sum: {
                            $cond: [
                                { $eq: ["$isSystemVoucher", true] },
                                "$totalAmount",
                                "$finalAmount"
                            ]
                        }
                    },
                    revenue: { 
                        $sum: {
                            $subtract: [
                                "$platformFee",
                                { $cond: [{ $eq: ["$isSystemVoucher", true] }, "$discountAmount", 0] }
                            ]
                        } 
                    },
                    tickets: { $sum: { $sum: "$orderItems.quantity" } },
                },
            },
            { $sort: { "_id.year": 1, "_id.month": 1 } },
        ]);

        const resaleStats = await ResaleOrder.aggregate([
            { $match: { status: "completed", createdAt: { $gte: sixMonthsAgo } } },
            {
                $group: {
                    _id: { year: { $year: "$createdAt" }, month: { $month: "$createdAt" } },
                    gmv: { $sum: "$amount" },
                    revenue: { $sum: "$platformFee" },
                },
            },
        ]);

        const adsStats = await AdvertisementOrder.aggregate([
            { $match: { status: "paid", createdAt: { $gte: sixMonthsAgo } } },
            {
                $group: {
                    _id: { year: { $year: "$createdAt" }, month: { $month: "$createdAt" } },
                    revenue: { $sum: "$amount" },
                },
            },
        ]);

        const orderAgg = await Order.aggregate([
            { $match: { status: "completed" } },
            { $group: { 
                _id: null, 
                gmv: { 
                    $sum: {
                        $cond: [
                            { $eq: ["$isSystemVoucher", true] },
                            "$totalAmount",
                            "$finalAmount"
                        ]
                    }
                }, 
                fee: { 
                    $sum: {
                        $subtract: [
                            "$platformFee",
                            { $cond: [{ $eq: ["$isSystemVoucher", true] }, "$discountAmount", 0] }
                        ]
                    } 
                } 
            } },
        ]);
        const resaleAgg = await ResaleOrder.aggregate([
            { $match: { status: "completed" } },
            { $group: { _id: null, gmv: { $sum: "$amount" }, fee: { $sum: "$platformFee" } } },
        ]);
        const adsAgg = await AdvertisementOrder.aggregate([
            { $match: { status: "paid" } },
            { $group: { _id: null, revenue: { $sum: "$amount" } } },
        ]);

        const withdrawalAgg = await WithdrawalRequest.aggregate([
            { $match: { status: "approved" } },
            { $group: { _id: null, totalWithdrawn: { $sum: "$amount" } } }
        ]);

        const totalGmv = (orderAgg[0]?.gmv || 0) + (resaleAgg[0]?.gmv || 0) + (adsAgg[0]?.revenue || 0);
        const totalNetRevenue = (orderAgg[0]?.fee || 0) + (resaleAgg[0]?.fee || 0) + (adsAgg[0]?.revenue || 0);
        
        const totalWithdrawn = withdrawalAgg[0]?.totalWithdrawn || 0;
        const pendingPayout = ((orderAgg[0]?.gmv || 0) + (resaleAgg[0]?.gmv || 0)) - ((orderAgg[0]?.fee || 0) + (resaleAgg[0]?.fee || 0)) - totalWithdrawn;

        const last6Months = [];
        for (let i = 5; i >= 0; i--) {
            const d = new Date();
            d.setMonth(d.getMonth() - i);
            last6Months.push({ month: d.getMonth() + 1, year: d.getFullYear() });
        }

        const formattedRevenue = last6Months.map((m) => {
            const stat = revenueStats.find((s) => s._id.month === m.month && s._id.year === m.year);
            const rStat = resaleStats.find((s) => s._id.month === m.month && s._id.year === m.year);
            const aStat = adsStats.find((s) => s._id.month === m.month && s._id.year === m.year);
            
            const monthGmv = (stat ? stat.gmv : 0) + (rStat ? rStat.gmv : 0) + (aStat ? aStat.revenue : 0);
            const monthRevenue = (stat ? stat.revenue : 0) + (rStat ? rStat.revenue : 0) + (aStat ? aStat.revenue : 0);

            return {
                name: `Tháng ${m.month}`,
                gmv: monthGmv,
                revenue: monthRevenue,
                tickets: stat ? stat.tickets : 0,
            };
        });

        const currentMonthData = formattedRevenue[formattedRevenue.length - 1];
        const previousMonthData = formattedRevenue[formattedRevenue.length - 2];
        
        let gmvGrowth = null;
        if (previousMonthData && previousMonthData.gmv > 0) {
            gmvGrowth = ((currentMonthData.gmv - previousMonthData.gmv) / previousMonthData.gmv) * 100;
        } else if (currentMonthData && currentMonthData.gmv > 0) {
            gmvGrowth = 'new';
        }

        let netGrowth = null;
        if (previousMonthData && previousMonthData.revenue > 0) {
            netGrowth = ((currentMonthData.revenue - previousMonthData.revenue) / previousMonthData.revenue) * 100;
        } else if (currentMonthData && currentMonthData.revenue > 0) {
            netGrowth = 'new';
        }

        const topEvents = await Order.aggregate([
            { $match: { status: "completed" } },
            { $group: { 
                _id: "$eventId", 
                totalRevenue: { 
                    $sum: {
                        $cond: [
                            { $eq: ["$isSystemVoucher", true] },
                            "$totalAmount",
                            "$finalAmount"
                        ]
                    }
                } 
            } },
            { $sort: { totalRevenue: -1 } },
            { $limit: 5 },
            { $lookup: { from: "events", localField: "_id", foreignField: "_id", as: "eventData" } },
            { $unwind: "$eventData" },
            { $project: { _id: 1, name: "$eventData.name", totalRevenue: 1, status: "$eventData.status" } }
        ]);

        const topOrganizers = await Order.aggregate([
            { $match: { status: "completed" } },
            { $lookup: { from: "events", localField: "eventId", foreignField: "_id", as: "event" } },
            { $unwind: "$event" },
            { $group: { 
                _id: "$event.orgId", 
                totalRevenue: { 
                    $sum: {
                        $cond: [
                            { $eq: ["$isSystemVoucher", true] },
                            "$totalAmount",
                            "$finalAmount"
                        ]
                    }
                } 
            } },
            { $sort: { totalRevenue: -1 } },
            { $limit: 5 },
            { $lookup: { from: "organizations", localField: "_id", foreignField: "_id", as: "orgData" } },
            { $unwind: "$orgData" },
            { $project: { _id: 1, name: "$orgData.name", email: "$orgData.email", totalRevenue: 1 } }
        ]);

        return res
            .status(200)
            .json({
                success: true,
                data: {
                    users: { total: totalUsers, customers: customersCount, organizers: organizersCount, admins: adminsCount, newThisMonth: newUsersThisMonth },
                    events: {
                        total: totalEvents,
                        pending: pendingEvents,
                        published: publishedEvents,
                        locked: lockedEvents,
                        newThisMonth: newEventsThisMonth
                    },
                    organizations: { totalApproved: totalOrganizations, pendingRequests: pendingOrganizerRequests },
                    venues: { total: totalVenues },
                    revenueByMonth: formattedRevenue,
                    revenue: { 
                        gmv: totalGmv, 
                        gmvGrowth,
                        net: totalNetRevenue, 
                        netGrowth,
                        payout: pendingPayout,
                        breakdown: {
                            tickets: (orderAgg[0]?.fee || 0) + (resaleAgg[0]?.fee || 0),
                            ads: (adsAgg[0]?.revenue || 0)
                        }
                    },
                    topLists: {
                        events: topEvents,
                        organizers: topOrganizers
                    }
                },
            });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi server:", error: error.message });
    }
}
