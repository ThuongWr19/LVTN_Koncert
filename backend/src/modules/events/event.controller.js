import { Event, TicketType, SeatingChart, PromoCode, GuestList, EventArtist } from "./event.model.js";
import { TempAsset } from "./tempAsset.model.js";
import { Ticket } from "../tickets/ticket.model.js";
import { Order } from "../orders/order.model.js";
import { SystemVoucher } from "../vouchers/voucher.model.js";
import { EventAssignment, Section, Row, Seat } from "./event.model.js";
import { AuditLog, Venue, SystemSetting } from "../admin/admin.model.js";
import { Artist } from "../artists/artist.model.js";
import { Organization, OrganizerMember, OrgWalletTransaction } from "../organizers/organizer.model.js";
import mongoose from "mongoose";
import { User } from "../users/user.model.js";
import { sendGuestTicketEmail, sendRevokeGuestTicketEmail, sendTicketStatusEmail } from "../../utils/utils.js";
import QRCode from "qrcode";
import { authenticator } from "otplib";
import slugify from "slugify";
import crypto from "crypto";

//[GET] /organizer/events/
export const getOrgEvents = async (req, res) => {
    try {
        const { orgId, role } = req.organizer;
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const skip = (page - 1) * limit;

        let query = { orgId };
        if (role === "manager") {
            const assigned = await EventAssignment.find({ managerId: req.userId }).select("eventId");
            const eventIds = assigned.map((a) => a.eventId);
            query._id = { $in: eventIds };
        }
        if (req.query.status) query.status = req.query.status;
        const events = await Event.find(query)
            .populate("venueId", "name")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean();
            
        const eventIdsForStats = events.map(e => e._id);
        const ticketTypes = await TicketType.find({ eventId: { $in: eventIdsForStats } });
        const ticketStats = await Ticket.aggregate([
            { $match: { eventId: { $in: eventIdsForStats }, status: { $in: ["active", "checked_in"] } } },
            { $group: { _id: "$eventId", count: { $sum: 1 } } }
        ]);

        const eventsWithStats = events.map(event => {
            const types = ticketTypes.filter(t => t.eventId.toString() === event._id.toString());
            const totalTickets = types.reduce((acc, t) => acc + (t.quantity || 0), 0);
            
            const stat = ticketStats.find(s => s._id.toString() === event._id.toString());
            const soldTickets = stat ? stat.count : 0;
            
            return {
                ...event,
                totalTickets,
                soldTickets
            };
        });

        const total = await Event.countDocuments(query);
        return res.status(200).json({ success: true, data: { events: eventsWithStats, total, page, limit } });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi lấy danh sách sự kiện.", error: error.message });
    }
};

//[GET] /organizer/events/:eventId
export const getEventDetail = async (req, res) => {
    try {
        const { eventId } = req.params;
        const event = await Event.findById(eventId).populate("venueId");

        const ticketTypesRaw = await TicketType.find({ eventId, status: { $ne: "hidden" } });
        const ticketTypes = await Promise.all(ticketTypesRaw.map(async (tt) => {
            const ticketsSold = await Ticket.countDocuments({ ticketTypeId: tt._id, status: { $in: ["active", "checked_in"] } });
            return {
                ...tt.toObject(),
                ticketsSold,
                totalQuantity: tt.totalQuantity !== undefined ? tt.totalQuantity : (tt.quantity + ticketsSold)
            };
        }));
        
        const seatingChart = await SeatingChart.findOne({ eventId });
        const promos = await PromoCode.find({ eventId });

        let sections = [];
        if (seatingChart) {
            sections = await Section.find({ chartId: seatingChart._id });
        }

        const eventArtists = await EventArtist.find({ eventId }).populate("artistId");
        const artists = eventArtists.map((ea) => ea.artistId).filter(Boolean);

        return res
            .status(200)
            .json({ success: true, data: { event, ticketTypes, seatingChart, sections, promos, artists } });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi lấy chi tiết sự kiện.", error: error.message });
    }
};

//[POST] /organizer/events/
export const createEvent = async (req, res) => {
    const session = await mongoose.startSession();
    session.startTransaction();
    try {
        const { orgId } = req.organizer;
        const { name, description, categoryId, venueId, eventType, isHybrid, startDate, endDate, visibility, artists } =
            req.body;

        if (!name || !startDate || !endDate)
            return res.status(400).json({ success: false, message: "Tên và ngày bắt đầu/kết thúc là bắt buộc." });

        if (new Date(startDate) >= new Date(endDate))
            return res.status(400).json({ success: false, message: "Ngày kết thúc phải sau ngày bắt đầu." });

        const imageUrl = req.files && req.files["image"] ? req.files["image"][0].path : "";
        const seatmapImage = req.files && req.files["seatmapImage"] ? req.files["seatmapImage"][0].path : "";
        
        const shortId = crypto.randomBytes(3).toString("hex");
        const slug = slugify(name, { lower: true, strict: true, locale: 'vi' }) + '-' + shortId;

        const event = await Event.create(
            [
                {
                    orgId,
                    name,
                    slug,
                    description,
                    categoryId,
                    venueId,
                    eventType: eventType || "single",
                    isHybrid: isHybrid || false,
                    startDate,
                    endDate,
                    imageUrl,
                    seatmapImage,
                    visibility: visibility || "public",
                    status: "draft",
                    createdBy: req.userId,
                },
            ],
            { session },
        );
        const createdEvent = event[0];

        if (artists && Array.isArray(artists) && artists.length > 0) {
            let parsedArtists = [];
            if (typeof artists === "string") {
                try {
                    parsedArtists = JSON.parse(artists);
                } catch (e) { }
            } else if (Array.isArray(artists)) {
                parsedArtists = artists;
            }

            if (parsedArtists.length > 0) {
                for (const art of parsedArtists) {
                    let artist;
                    if (art._id) {
                        artist = await Artist.findById(art._id).session(session);
                        if (!artist) continue;
                    } else if (art.name) {
                        artist = await Artist.findOne({
                            name: { $regex: `^${art.name.trim()}$`, $options: "1" },
                        }).session(session);
                        if (!artist) {
                            const newArtist = await Artist.create(
                                [{ name: art.name.trim(), status: "pending", requestedBy: orgId }],
                                { session },
                            );
                            artist = newArtist[0];
                        }
                    }
                    if (artist)
                        await EventArtist.create([{ eventId: createdEvent._id, artistId: artist._id }], { session });
                }
            }
        }

        if (description) {
            const regex = /<img[^>]+src="([^">]+)"/g;
            let match;
            const usedUrls = [];
            while ((match = regex.exec(description)) !== null) {
                usedUrls.push(match[1]);
            }
            if (usedUrls.length > 0) {
                await TempAsset.deleteMany({ url: { $in: usedUrls } }, { session });
            }
        }

        await session.commitTransaction();
        session.endSession();

        return res.status(201).json({ success: true, data: { eventId: createdEvent._id } });
    } catch (error) {
        await session.abortTransaction();
        session.endSession();
        return res.status(500).json({ success: false, message: "Lỗi khởi tạo sự kiện.", error: error.message });
    }
};

//[PUT] /organizer/events/:eventId
export const updateEvent = async (req, res) => {
    const session = await mongoose.startSession();
    session.startTransaction();
    try {
        const event = req.event;
        const { role, orgId } = req.organizer;
        const { artists, ...updateData } = req.body;

        const ticketsSold = await Ticket.countDocuments({
            eventId: event._id,
            orderItemId: { $exists: true },
            status: { $in: ["active", "checked_in"] },
        }).session(session);

        if (ticketsSold > 0 && role !== "owner") {
            await session.abortTransaction();
            session.endSession();
            return res
                .status(403)
                .json({ success: false, message: "Sự kiện đã mở bán. Chỉ Owner mới được quyền điều chỉnh." });
        }

        const restrictedStatuses = ["cancelled", "pending_cancellation", "cancelled_pending_refund"];
        if (restrictedStatuses.includes(event.status)) {
            await session.abortTransaction();
            session.endSession();
            return res.status(403).json({
                success: false,
                message: "Không thể chỉnh sửa sự kiện đã hủy hoặc đang trong quá trình hủy."
            });
        }

        const oldVenueId = event.venueId ? event.venueId.toString() : null;
        const newVenueId = req.body.venueId ? req.body.venueId.toString() : null;

        const protectedFields = ["_id", "orgId", "createdBy", "createdAt"];
        Object.keys(req.body).forEach((key) => {
            if (!protectedFields.includes(key)) event[key] = req.body[key];
        });

        if (req.files && req.files["image"]) event.imageUrl = req.files["image"][0].path;
        if (req.files && req.files["seatmapImage"]) event.seatmapImage = req.files["seatmapImage"][0].path;

        if (newVenueId && oldVenueId && newVenueId !== oldVenueId) {
            if (ticketsSold > 0) {
                await session.abortTransaction();
                session.endSession();
                return res.status(400).json({ success: false, message: "Không thể đổi địa điểm vì sự kiện đã phát sinh giao dịch bán vé." });
            }

            event.useCustomSeating = false;
            const newVenue = await Venue.findById(newVenueId).session(session);
            if (newVenue) {
                event.seatingLayout = newVenue.seatingLayout || null;
            } else {
                event.seatingLayout = null;
            }

            const oldChart = await SeatingChart.findOne({ eventId: event._id }).session(session);
            if (oldChart) {
                const oldSections = await Section.find({ chartId: oldChart._id }).session(session);
                const sectionIds = oldSections.map(s => s._id);
                const oldRows = await Row.find({ sectionId: { $in: sectionIds } }).session(session);
                const rowIds = oldRows.map(r => r._id);
                
                await Seat.deleteMany({ rowId: { $in: rowIds } }, { session });
                await Row.deleteMany({ sectionId: { $in: sectionIds } }, { session });
                await Section.deleteMany({ chartId: oldChart._id }, { session });
                await SeatingChart.findByIdAndDelete(oldChart._id, { session });
            }
        }

        event.updatedAt = Date.now();
        await event.save();

        if (artists !== undefined) {
            await EventArtist.deleteMany({ eventId: event._id }, { session });

            let parsedArtists = [];
            if (typeof artists === "string") {
                try {
                    parsedArtists = JSON.parse(artists);
                } catch (e) { }
            } else if (Array.isArray(artists)) {
                parsedArtists = artists;
            }

            if (parsedArtists.length > 0) {
                for (const art of parsedArtists) {
                    let artist;
                    if (art._id) {
                        artist = await Artist.findById(art._id).session(session);
                    } else if (art.name) {
                        artist = await Artist.findOne({
                            name: { $regex: `^${art.name.trim()}$`, $options: "1" },
                        }).session(session);
                        if (!artist) {
                            const newArtist = await Artist.create(
                                [{ name: art.name.trim(), status: "pending", requestedBy: orgId }],
                                { session },
                            );
                            artist = newArtist[0];
                        }
                    }
                    if (artist) {
                        await EventArtist.create([{ eventId: event._id, artistId: artist._id }], { session });
                    }
                }
            }
        }

        if (req.body.description) {
            const regex = /<img[^>]+src="([^">]+)"/g;
            let match;
            const usedUrls = [];
            while ((match = regex.exec(req.body.description)) !== null) {
                usedUrls.push(match[1]);
            }
            if (usedUrls.length > 0) {
                await TempAsset.deleteMany({ url: { $in: usedUrls } }, { session });
            }
        }

        await session.commitTransaction();
        session.endSession();
        return res.status(200).json({ success: true, message: "Cập nhật sự kiện thành công." });
    } catch (error) {
        await session.abortTransaction();
        session.endSession();
        return res.status(500).json({ success: false, message: "Lỗi cập nhật sự kiện.", error: error.message });
    }
};

//[POST] /organizer/events/:eventId/ticket-types
export const createTicketType = async (req, res) => {
    try {
        const { eventId } = req.params;
        const {
            name,
            description,
            price,
            quantity,
            type,
            minPerOrder = 1,
            maxPerOrder,
            saleStart,
            saleEnd,
            isEarlyBird = false,
            earlyBirdEnd,
        } = req.body;

        const event = await Event.findById(eventId);
        if (!event) return res.status(404).json({ success: false, message: "Không tìm thấy sự kiện." });

        if (saleEnd && event.endDate) {
            const saleEndDate = new Date(saleEnd);
            const eventEndDate = new Date(event.endDate);
            if (saleEndDate > eventEndDate) {
                return res
                    .status(400)
                    .json({
                        success: false,
                        message: "Thời gian ngưng bán vé không thể sau thời gian kết thúc sự kiện.",
                    });
            }
        }

        const ticketType = await TicketType.create({
            eventId,
            name,
            description,
            price,
            quantity,
            totalQuantity: quantity,
            type: type || "standing",
            minPerOrder,
            maxPerOrder,
            saleStart,
            saleEnd,
            isEarlyBird,
            earlyBirdEnd,
        });

        return res.status(201).json({ success: true, data: { ticketTypeId: ticketType._id } });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi tạo hạng vé.", error: error.message });
    }
};

//[PUT] /organizer/events/:eventId/ticket-types/:ticketId
export const updateTicketType = async (req, res) => {
    try {
        const { eventId, ticketTypeId } = req.params;
        const updateData = req.body;

        const event = await Event.findById(eventId);
        if (!event) return res.status(404).json({ success: false, message: "Không tìm thấy sự kiện." });

        const ticketType = await TicketType.findById(ticketTypeId);
        if (!ticketType) return res.status(404).json({ success: false, message: "Không tìm thấy hạng vé." });

        if (updateData.saleEnd && event.endDate) {
            const saleEndDate = new Date(updateData.saleEnd);
            const eventEndDate = new Date(event.endDate);
            if (saleEndDate > eventEndDate) {
                return res
                    .status(400)
                    .json({
                        success: false,
                        message: "Thời gian ngưng bán vé không thể sau thời gian kết thúc sự kiện.",
                    });
            }
        }

        const ticketsSold = await Ticket.countDocuments({ ticketTypeId, status: { $in: ["active", "checked_in"] } });

        if (ticketsSold > 0 && updateData.price !== undefined && Number(updateData.price) !== Number(ticketType.price)) {
            return res.status(403).json({ success: false, message: "Hạng vé đã phát sinh giao dịch, không thể sửa giá." });
        }

        if (updateData.quantity !== undefined) {
            const newTotalQuantity = Number(updateData.quantity);
            if (newTotalQuantity < ticketsSold) {
                return res.status(400).json({
                    success: false,
                    message: `Không thể giảm số lượng xuống ${newTotalQuantity}. Hạng vé này đã bán được ${ticketsSold} vé.`,
                });
            }
            updateData.totalQuantity = newTotalQuantity;
            updateData.quantity = newTotalQuantity - ticketsSold;
        }

        const updatedTicketType = await TicketType.findByIdAndUpdate(ticketTypeId, updateData, { returnDocument: "after" });
        return res.status(200).json({ success: true, message: "Cập nhật hạng vé thành công", data: { ticketType: updatedTicketType } });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi tạo hạng vé.", error: error.message });
    }
};

//[DELETE] /organizer/events/:eventId/ticket-types/:ticketId
export const deleteTicketType = async (req, res) => {
    try {
        const { ticketTypeId } = req.params;
        const isSold = await Ticket.findOne({ ticketTypeId });
        if (isSold) {
            await TicketType.findByIdAndUpdate(ticketTypeId, { status: "locked" });
            return res.status(200).json({ success: true, message: "Hạng vé đã được khóa lại do đã có giao dịch." });
        }
        await TicketType.findByIdAndDelete(ticketTypeId);
        return res.status(200).json({ success: true, message: "Đã xóa hạng vé." });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi xóa hạng vé", error: error.message });
    }
};

//[PUT] /organizer/events/:eventId/ticket-types/:ticketId/unlock
export const unlockTicketType = async (req, res) => {
    try {
        const { ticketTypeId } = req.params;
        const ticketType = await TicketType.findById(ticketTypeId);
        if (!ticketType) return res.status(404).json({ success: false, message: "Không tìm thấy hạng vé." });

        if (ticketType.status !== "locked") {
            return res.status(400).json({ success: false, message: "Hạng vé chưa bị khóa." });
        }

        ticketType.status = "available";
        await ticketType.save();

        return res.status(200).json({ success: true, message: "Đã mở khóa hạng vé thành công." });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi mở khóa hạng vé", error: error.message });
    }
};

export const getTicketTypes = async (req, res) => {
    try {
        const ticketTypes = await TicketType.find()
            .populate("eventId", "name")
            .select("_id name price description")
            .sort({ createdAt: -1 })
            .limit(200);
        return res.status(200).json({ success: true, data: ticketTypes });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

//[POST] /organizer/events/:eventId/seating
export const configureSeating = async (req, res) => {
    try {
        const { eventId } = req.params;
        const { venueId, externalSeatmapId } = req.body;

        const backgroundImage = req.file ? req.file.path : req.body.backgroundImage;
        const chart = await SeatingChart.findOneAndUpdate(
            { eventId },
            { venueId, externalSeatmapId, backgroundImage },
            { upsert: true, returnDocument: "after" },
        );
        return res.status(200).json({ success: true, data: { chartId: chart._id } });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi cấu hình sơ đồ ghế", error: error.message });
    }
};

//[GET] /organizer/events/:eventId/promo-codes
export const getPromoCodes = async (req, res) => {
    try {
        const promos = await PromoCode.find({ eventId: req.params.eventId }).sort({ createdAt: -1 });
        return res.status(200).json({ success: true, data: { promos } });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi lấy mã giảm giá", error: error.message });
    }
};

//[GET] /api/events/:eventId/promo-codes/public
export const getPublicPromoCodes = async (req, res) => {
    try {
        const { eventId } = req.params;
        let actualEventId = eventId;
        const isObjectId = mongoose.Types.ObjectId.isValid(eventId);
        if (!isObjectId) {
            const event = await Event.findOne({ slug: eventId }).select("_id");
            if (!event) return res.status(404).json({ success: false, message: "Sự kiện không tồn tại." });
            actualEventId = event._id;
        }

        const promos = await PromoCode.find({
            eventId: actualEventId,
            isPublic: true,
            isActive: true,
            validUntil: { $gt: new Date() },
        })
            .select("-usedBy")
            .sort({ createdAt: -1 })
            .lean();

        const systemPromos = await SystemVoucher.find({
            target: "user",
            status: "active",
            validUntil: { $gt: new Date() },
        }).lean();

        const allPromos = [...promos, ...systemPromos];

        return res.status(200).json({ success: true, data: { promos: allPromos } });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi lấy mã giảm giá", error: error.message });
    }
};

//[POST] /organizer/events/:eventId/promo-codes
export const createPromoCodes = async (req, res) => {
    try {
        const { eventId } = req.params;
        const {
            code,
            discountType,
            discountValue,
            maxUses,
            validFrom,
            validUntil,
            applicableTicketTypes,
            isPublic,
            isActive,
            maxDiscountAmount,
            minOrderValue,
            minTicketQuantity,
            maxUsesPerUser,
        } = req.body;

        if (!code || !discountType || discountValue === undefined || !validFrom || !validUntil) {
            return res.status(400).json({ success: false, message: "Vui lòng cung cấp đủ thông tin bắt buộc" });
        }

        const existing = await PromoCode.findOne({ code: code.trim().toUpperCase() });
        if (existing) return res.status(409).json({ success: false, message: "Mã giảm giá đã tồn tại." });

        const promo = await PromoCode.create({
            eventId,
            code: code.trim().toUpperCase(),
            isPublic: isPublic ?? false,
            isActive: isActive ?? true,
            discountType,
            discountValue,
            maxDiscountAmount: maxDiscountAmount || null,
            minOrderValue: minOrderValue || 0,
            minTicketQuantity: minTicketQuantity || 1,
            maxUses: maxUses || 1,
            maxUsesPerUser: maxUsesPerUser || 1,
            validFrom,
            validUntil,
            applicableTicketTypes: applicableTicketTypes || [],
        });
        return res.status(201).json({ success: true, message: "Tạo mã giảm giá thành công", data: { promo } });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi tạo mã giảm giá", error: error.message });
    }
};

//[POST] /api/events/:eventId/promo-codes/validate
export const validatePromoCode = async (req, res) => {
    try {
        const { code, orderValue, ticketQuantity, ticketTypes } = req.body;
        const userId = req.user ? req.user.id : null;
        
        const { eventId } = req.params;
        let actualEventId = eventId;
        const isObjectId = mongoose.Types.ObjectId.isValid(eventId);
        if (!isObjectId) {
            const event = await Event.findOne({ slug: eventId }).select("_id");
            if (!event) return res.status(404).json({ success: false, message: "Sự kiện không tồn tại." });
            actualEventId = event._id;
        }

        let promo = await PromoCode.findOne({ code: code.trim().toUpperCase(), eventId: actualEventId });
        let isSystemVoucher = false;

        if (!promo) {
            promo = await SystemVoucher.findOne({ code: code.trim().toUpperCase(), target: "user" });
            if (promo) isSystemVoucher = true;
        }

        if (!promo) return res.status(404).json({ success: false, message: "Mã giảm giá không tồn tại." });
        if (isSystemVoucher && promo.status !== "active") return res.status(400).json({ success: false, message: "Mã giảm giá hệ thống đã bị khoá." });
        if (!isSystemVoucher && !promo.isActive) return res.status(400).json({ success: false, message: "Mã giảm giá đã bị khoá." });

        const now = new Date();
        if (now < new Date(promo.validFrom))
            return res.status(400).json({ success: false, message: "Mã giảm giá chưa đến thời gian áp dụng." });
        if (now > new Date(promo.validUntil))
            return res.status(400).json({ success: false, message: "Mã giảm giá đã hết hạn." });

        if (!isSystemVoucher && promo.usedCount >= promo.maxUses)
            return res.status(400).json({ success: false, message: "Mã giảm giá đã hết lượt sử dụng." });
        if (isSystemVoucher && promo.usageLimit > 0 && promo.usedCount >= promo.usageLimit)
            return res.status(400).json({ success: false, message: "Mã giảm giá hệ thống đã hết lượt sử dụng." });

        if (orderValue !== undefined && orderValue < promo.minOrderValue) {
            return res
                .status(400)
                .json({ success: false, message: `Đơn hàng phải từ ${promo.minOrderValue}đ để áp dụng mã này.` });
        }

        if (ticketQuantity !== undefined && ticketQuantity < promo.minTicketQuantity) {
            return res
                .status(400)
                .json({ success: false, message: `Cần mua ít nhất ${promo.minTicketQuantity} vé để áp dụng mã này.` });
        }

        if (userId && !isSystemVoucher) {
            const userUsage = promo.usedBy.filter((u) => u.userId.toString() === userId.toString());
            if (userUsage.length >= promo.maxUsesPerUser) {
                return res.status(400).json({ success: false, message: "Bạn đã hết lượt sử dụng mã này." });
            }
        }

        if (!isSystemVoucher && promo.applicableTicketTypes && promo.applicableTicketTypes.length > 0) {
            if (!ticketTypes || ticketTypes.length === 0) {
                return res.status(400).json({ success: false, message: "Không tìm thấy loại vé để áp dụng mã." });
            }

            const promoTicketTypeIds = promo.applicableTicketTypes.map((id) => id.toString());
            const hasValidTicket = ticketTypes.some((tId) => promoTicketTypeIds.includes(tId.toString()));

            if (!hasValidTicket) {
                return res
                    .status(400)
                    .json({ success: false, message: "Mã giảm giá không áp dụng cho các hạng vé trong đơn hàng này." });
            }
        }

        let discountAmount = 0;
        if (promo.discountType === "fixed") {
            discountAmount = promo.discountValue;
        } else if (promo.discountType === "percentage") {
            discountAmount = (orderValue * promo.discountValue) / 100;
            if (promo.maxDiscountAmount && discountAmount > promo.maxDiscountAmount) {
                discountAmount = promo.maxDiscountAmount;
            }
        }

        if (discountAmount > orderValue) discountAmount = orderValue;

        return res
            .status(200)
            .json({
                success: true,
                message: "Áp dụng mã giảm giá thành công",
                data: {
                    promoId: promo._id,
                    discountAmount,
                    discountType: promo.discountType,
                    discountValue: promo.discountValue,
                },
            });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi xác thực mã giảm giá", error: error.message });
    }
};

//[POST] /api/events/:eventId/promo-codes/collect
export const collectPromoCode = async (req, res) => {
    try {
        const { code } = req.body;
        return res.status(200).json({ success: true, message: "Đã lưu mã vào ví thành công." });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi sưu tầm mã giảm giá", error: error.message });
    }
};

//[PUT] /organizer/events/:eventId/promo-codes/:promoId
export const updatePromoCode = async (req, res) => {
    try {
        const { promoId } = req.params;
        const { discountType, discountValue, code } = req.body;

        const currentPromo = await PromoCode.findById(promoId);
        if (!currentPromo) {
            return res.status(404).json({ success: false, message: "Không tìm thấy mã giảm giá" });
        }

        const usedCount = await Order.countDocuments({
            promoId: promoId,
            status: { $in: ["paid", "completed", "pending"] },
        });

        if (usedCount > 0 || (currentPromo.usedCount && currentPromo.usedCount > 0)) {
            const isChangingDiscount =
                (discountValue !== undefined && Number(discountValue) !== Number(currentPromo.discountValue)) ||
                (discountType !== undefined && discountType !== currentPromo.discountType) ||
                (code !== undefined && code.trim().toUpperCase() !== currentPromo.code);

            if (isChangingDiscount) {
                return res
                    .status(403)
                    .json({
                        success: false,
                        message: "Mã đã được sử dụng, không thể sửa mức giảm, chỉ có thể vô hiệu hóa",
                    });
            }
        }

        const promo = await PromoCode.findByIdAndUpdate(promoId, req.body, { returnDocument: "after" });
        return res.status(200).json({ success: true, message: "Cập nhật mã thành công", data: { promo } });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi cập nhật mã", error: error.message });
    }
};

//[DELETE] /organizer/events/:eventId/promo-codes/:promoId
export const deletePromoCode = async (req, res) => {
    try {
        const { promoId } = req.params;
        const currentPromo = await PromoCode.findById(promoId);
        if (!currentPromo) {
            return res.status(404).json({ success: false, message: "Không tìm thấy mã giảm giá" });
        }

        const usedCount = await Order.countDocuments({
            promoId: promoId,
            status: { $in: ["paid", "completed", "pending"] },
        });

        if (usedCount > 0 || (currentPromo.usedCount && currentPromo.usedCount > 0)) {
            const promo = await PromoCode.findByIdAndUpdate(promoId, { isActive: false }, { returnDocument: "after" });
            return res
                .status(200)
                .json({
                    success: true,
                    message: "Mã giảm giá đã được sử dụng nên chỉ được vô hiệu hóa",
                    data: { promo },
                });
        }

        const promo = await PromoCode.findByIdAndDelete(promoId);
        return res.status(200).json({ success: true, message: "Xóa mã giảm giá thành công", data: { promo } });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi xóa mã giảm giá", error: error.message });
    }
};

//[POST] /organizer/events/:eventId/guest-list
export const addGuestVIP = async (req, res) => {
    try {
        const { eventId } = req.params;
        const { name, email, phone, ticketTypeId } = req.body;
        const guest = await GuestList.create({
            eventId,
            ticketTypeId,
            name,
            email: email.trim().toLowerCase(),
            phone,
            invitationSent: true,
            ticketIssued: false,
        });
        return res.status(201).json({ success: true, data: { guestId: guest._id } });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi lưu khách mời", error: error.message });
    }
};

//[POST] /organizer/events/:eventId/guest-list/import
export const importGuestList = async (req, res) => {
    try {
        const { eventId } = req.params;
        const { guests, ticketTypeId } = req.body;
        if (!guests || guests.length === 0) return res.status(400).json({ success: false, message: "Danh sách rỗng." });

        const bulkOps = guests.map((g) => ({
            insertOne: {
                document: {
                    eventId,
                    ticketTypeId,
                    name: g.name,
                    email: g.email.trim().toLowerCase(),
                    phone: g.phone,
                    invitationSent: true,
                    ticketIssued: false,
                },
            },
        }));
        await GuestList.bulkWrite(bulkOps, { ordered: false });
        return res.status(201).json({ success: true, message: `Import khách mời thành công.` });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi import khách mời", error: error.message });
    }
};

//[GET] /organizer/events/:eventId/dashboard
export const getEventDashboard = async (req, res) => {
    try {
        const { eventId } = req.params;

        const event = await Event.findById(eventId);
        if (!event) return res.status(404).json({ success: false, message: "Sự kiện không tồn tại" });

        const ticketTypes = await TicketType.find({ eventId });

        const orderStats = await Order.aggregate([
            { $match: { eventId: new mongoose.Types.ObjectId(eventId), status: "completed" } },
            {
                $group: {
                    _id: null,
                    totalGross: { 
                        $sum: {
                            $cond: [
                                { $eq: ["$isSystemVoucher", true] },
                                "$totalAmount",
                                "$finalAmount"
                            ]
                        }
                    },
                    totalPlatformFee: { $sum: "$platformFee" },
                    totalOrders: { $sum: 1 },
                },
            },
        ]);
        const grossRevenue = orderStats[0]?.totalGross || 0;
        const netRevenue = grossRevenue - (orderStats[0]?.totalPlatformFee || 0);

        const totalTicketsIssued = ticketTypes.reduce((acc, t) => acc + (t.quantity || 0), 0);
        const ticketStatsRaw = await Ticket.aggregate([
            { $match: { eventId: new mongoose.Types.ObjectId(eventId), status: { $in: ["active", "checked_in"] } } },
            { $group: { _id: "$status", count: { $sum: 1 } } },
        ]);
        let totalTicketsSold = 0;
        let checkedInTicketsCount = 0;
        ticketStatsRaw.forEach((s) => {
            if (s._id === "active") totalTicketsSold += s.count;
            if (s._id === "checked_in") {
                totalTicketsSold += s.count;
                checkedInTicketsCount += s.count;
            }
        });

        const ticketClassStats = await Ticket.aggregate([
            { $match: { eventId: new mongoose.Types.ObjectId(eventId), status: { $in: ["active", "checked_in"] } } },
            { $group: { _id: "$ticketTypeId", count: { $sum: 1 } } },
        ]);

        const ticketClassDistribution = ticketTypes.map((type) => {
            const stat = ticketClassStats.find((s) => s._id && s._id.toString() === type._id.toString());
            return { name: type.name, price: type.price, sold: stat ? stat.count : 0, total: type.quantity || 0 };
        });

        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

        const salesByDayRaw = await Order.aggregate([
            {
                $match: {
                    eventId: new mongoose.Types.ObjectId(eventId),
                    status: "completed",
                    createdAt: { $gte: thirtyDaysAgo },
                },
            },
            {
                $group: {
                    _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: "Asia/Ho_Chi_Minh" } },
                    revenue: { 
                        $sum: {
                            $cond: [
                                { $eq: ["$isSystemVoucher", true] },
                                "$totalAmount",
                                "$finalAmount"
                            ]
                        }
                    },
                    orders: { $sum: 1 },
                },
            },
            { $sort: { _id: 1 } },
        ]);

        const salesVelocity = [];
        for (let i = 29; i >= 0; i--) {
            const d = new Date();
            d.setDate(d.getDate() - i);
            const dateStr = d.toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });
            const stat = salesByDayRaw.find((r) => r._id === dateStr);
            salesVelocity.push({ date: dateStr, revenue: stat ? stat.revenue : 0, orders: stat ? stat.orders : 0 });
        }

        const recentOrdersRaw = await Order.find({ eventId, status: "completed" })
            .populate("userId", "full_name email")
            .sort({ createdAt: -1 })
            .limit(5)
            .lean();

        const recentOrders = recentOrdersRaw.map(o => ({
            ...o,
            grossAmount: o.isSystemVoucher ? o.totalAmount : o.finalAmount
        }));

        return res
            .status(200)
            .json({
                success: true,
                data: {
                    metrics: {
                        grossRevenue,
                        netRevenue,
                        totalTicketsIssued,
                        totalTicketsSold,
                        checkedInTicketsCount,
                        escrowBalance: event.escrowBalance,
                        status: event.status
                    },
                    ticketClassDistribution,
                    salesVelocity,
                    recentOrders,
                },
            });
    } catch (error) {
        console.error("GET DASHBOARD ERROR:", error);
        return res
            .status(500)
            .json({ success: false, message: "Lỗi lấy thống kê sự kiện", error: error.message, stack: error.stack });
    }
};

//[GET] /organizer/events/:eventId/dashboard
export const getEventAttendees = async (req, res) => {
    try {
        const { eventId } = req.params;
        const { status, search } = req.query;
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const skip = (page - 1) * limit;

        let query = { eventId };
        if (status) query.status = status;

        if (search) {
            const searchRegex = new RegExp(search, "i");
            const matchedUsers = await User.find({
                $or: [{ email: searchRegex }, { phone: searchRegex }, { full_name: searchRegex }],
            }).select("_id");
            const userIds = matchedUsers.map((u) => u._id);

            query.$or = [{ ticketCode: searchRegex }, { userId: { $in: userIds } }];
        }

        const tickets = await Ticket.find(query)
            .populate("userId", "email phone full_name")
            .populate("orderItemId")
            .populate("checkedInBy", "full_name")
            .sort({ issuedAt: -1 })
            .skip(skip)
            .limit(limit);
        const total = await Ticket.countDocuments(query);
        return res.status(200).json({ success: true, data: { tickets, total, page, limit } });
    } catch (error) {
        return res
            .status(500)
            .json({ success: false, message: "Lỗi lấy danh sách người tham gia.", error: error.message });
    }
};

export const uploadDescriptionImage = async (req, res) => {
    try {
        if (!req.file || !req.file.path) {
            return res.status(400).json({ success: false, message: "Không tìm thấy file ảnh" });
        }

        await TempAsset.create({ url: req.file.path, publicId: req.file.filename, uploader: req.userId });

        return res.status(200).json({ success: true, data: { url: req.file.path } });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi tải ảnh lên", error: error.message });
    }
};

//[GET] /organizer/events/:eventId/tickets/:ticketId/lock
export const lockTicket = async (req, res) => {
    try {
        const { ticketId } = req.params;
        const { reason } = req.body;
        if (!reason) return res.status(400).json({ success: false, message: "Cần lý do khóa vé." });

        const ticket = await Ticket.findByIdAndUpdate(ticketId, { status: "locked" })
            .populate("userId")
            .populate("eventId");
        if (!ticket) return res.status(404).json({ success: false, message: "Vé không tồn tại." });

        await AuditLog.create({
            actor_id: req.userId,
            action: "lock_ticket",
            target_type: "Ticket",
            target_id: ticket._id,
            reason: reason,
            severity: "warning",
        });

        if (ticket.userId && ticket.userId.email) {
            await sendTicketStatusEmail(
                ticket.userId.email,
                ticket.eventId.name,
                ticket.userId.full_name,
                true,
                reason,
            );
        }

        return res.status(200).json({ success: true, message: "Khóa vé thành công." });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi khoá vé", error: error.message });
    }
};

//[PUT] /organizer/events/:eventId/tickets/:ticketId/unlock
export const unlockTicket = async (req, res) => {
    try {
        const { ticketId } = req.params;
        const { reason } = req.body;
        if (!reason) return res.status(400).json({ success: false, message: "Cần lý do mở khóa vé." });

        const ticket = await Ticket.findByIdAndUpdate(ticketId, { status: "active" })
            .populate("userId")
            .populate("eventId");
        if (!ticket) return res.status(404).json({ success: false, message: "Vé không tồn tại." });

        await AuditLog.create({
            actor_id: req.userId,
            action: "unlock_ticket",
            target_type: "Ticket",
            target_id: ticket._id,
            reason: reason,
            severity: "info",
        });

        if (ticket.userId && ticket.userId.email) {
            await sendTicketStatusEmail(
                ticket.userId.email,
                ticket.eventId.name,
                ticket.userId.full_name,
                false,
                reason,
            );
        }

        return res.status(200).json({ success: true, message: "Mở khóa vé thành công." });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi mở khoá vé", error: error.message });
    }
};

// //[GET] /organizer/events/:eventId/reviews/:reviewId/hide
// export const hideEventReview = async (req, res) => {
// 	try {
// 		const { reviewId } = req.params;
// 		await Review.findByIdAndUpdate(reviewId, { status: "hidden" });
// 		return res.status(200).json({ success: true, message: "Đã ẩn đánh giá vi phạm thành công." });
// 	} catch (error) {
// 		return res.status(500).json({ success: false, message: "Lỗi ẩn đánh giá", error: error.message });
// 	}
// };

//[POST] /organizer/events/:eventId/publish
export const publishEvent = async (req, res) => {
    try {
        const eventId = req.params.eventId;
        const { orgId } = req.organizer;

        const event = await Event.findOne({ _id: eventId, orgId });
        if (!event) {
            return res
                .status(404)
                .json({ success: false, message: "Sự kiện không tồn tại hoặc bạn không có quyền thao tác." });
        }

        if (event.status !== "draft") {
            return res
                .status(400)
                .json({ success: false, message: "Chỉ có thể xuất bản sự kiện ở trạng thái Bản nháp." });
        }

        if (!event.imageUrl || !event.categoryId || !event.venueId) {
            return res
                .status(400)
                .json({
                    success: false,
                    message: "Vui lòng cập nhật đầy đủ Ảnh bìa, Địa điểm và Danh mục trước khi xuất bản.",
                });
        }

        const ticketTypes = await TicketType.find({ eventId });
        if (ticketTypes.length === 0) {
            return res.status(400).json({ success: false, message: "Cần ít nhất một hạng vé để phát hành." });
        }

        const hasSeatedTickets = ticketTypes.some((t) => t.type === "seated");
        if (hasSeatedTickets) {
            const seatingChart = await SeatingChart.findOne({ eventId });
            if (!seatingChart) {
                return res
                    .status(400)
                    .json({
                        success: false,
                        message:
                            "Sự kiện có hạng vé có ghế ngồi (seated) nên bắt buộc phải thiết lập Sơ đồ ghế trước khi xuất bản.",
                    });
            }
        }

        const setting = await SystemSetting.findOne();
        const DEPOSIT_AMOUNT = setting?.eventDepositFee ?? 500000;
        const org = await Organization.findById(orgId);

        if (!org || (org.walletBalance || 0) < DEPOSIT_AMOUNT) {
            return res.status(400).json({
                success: false,
                message: `Số dư ví không đủ. Bạn cần đóng ${DEPOSIT_AMOUNT.toLocaleString()}đ phí ký quỹ để xuất bản sự kiện. Vui lòng nạp thêm tiền.`,
            });
        }

        await Organization.findByIdAndUpdate(orgId, { $inc: { walletBalance: -DEPOSIT_AMOUNT } });

        await OrgWalletTransaction.create({
            orgId,
            eventId,
            amount: -DEPOSIT_AMOUNT,
            type: "event_deposit",
            status: "success",
            referenceId: eventId,
            description: `Thanh toán phí ký quỹ xuất bản sự kiện: ${event.name}`,
        });

        event.status = "pending";
        event.depositAmount = DEPOSIT_AMOUNT;
        event.updatedAt = Date.now();
        await event.save();

        await AuditLog.create({
            actor_id: req.userId,
            action: "publish_event",
            target_type: "Event",
            target_id: eventId,
            reason: "Yêu cầu duyệt sự kiện",
            severity: "info",
        });

        return res
            .status(200)
            .json({ success: true, message: "Đã yêu cầu xuất bản sự kiện. Vui lòng chờ Ban quản trị phê duyệt." });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi phát hành sự kiện.", error: error.message });
    }
};

//[POST] /organizer/events/:eventId/cancel
export const cancelEventByBTC = async (req, res) => {
    try {
        const { reason } = req.body;
        if (!reason) return res.status(400).json({ success: false, message: "Vui lòng nhập lý do hủy." });

        const event = req.event;

        if (new Date() >= new Date(event.startDate)) {
            return res.status(400).json({ success: false, message: "Sự kiện đã bắt đầu hoặc kết thúc, không thể yêu cầu hủy." });
        }

        if (event.status === "cancelled" || event.status === "pending_cancellation" || event.status === "cancelled_pending_refund") {
            return res.status(400).json({ success: false, message: "Sự kiện đã bị hủy hoặc đang chờ duyệt hủy." });
        }

        const ticketsSold = await Ticket.countDocuments({
            eventId: event._id,
            status: { $in: ["active", "checked_in"] },
        });

        if (ticketsSold > 0) {
            event.status = "pending_cancellation";
            event.cancellationReason = reason;
            event.updatedAt = Date.now();
            await event.save();

            const { EventCancellationRequest } = await import("./eventCancellationRequest.model.js");

            await EventCancellationRequest.create({
                eventId: event._id,
                requestedBy: req.userId,
                reason: reason,
                status: "pending"
            });
        } else {
            event.status = "cancelled";
            event.cancellationReason = reason;
            event.updatedAt = Date.now();
            await event.save();
        }

        await AuditLog.create({
            actor_id: req.userId,
            action: "cancel_event",
            target_type: "Event",
            target_id: event._id,
            reason: reason,
            severity: "critical",
        });

        const message =
            ticketsSold > 0 ? "Sự kiện đã bán vé. Yêu cầu hủy đang chờ Ban quản trị phê duyệt." : "Đã hủy sự kiện thành công vì chưa có vé nào được bán.";
        return res.status(200).json({ success: true, message });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi đóng sự kiện.", error: error.message });
    }
};

//[POST] /events/:eventId/dispute
export const createDispute = async (req, res) => {
    try {
        const { eventId } = req.params;
        const { reason } = req.body;

        if (!reason) return res.status(400).json({ success: false, message: "Vui lòng nhập lý do khiếu nại." });

        const ticket = await Ticket.findOne({ eventId, userId: req.userId, status: "active" });
        if (!ticket) {
            return res.status(403).json({ success: false, message: "Bạn phải sở hữu vé hợp lệ của sự kiện này mới được khiếu nại." });
        }

        const { Dispute } = await import("../disputes/dispute.model.js");

        const existingDispute = await Dispute.findOne({ eventId, userId: req.userId });
        if (existingDispute) {
            return res.status(400).json({ success: false, message: "Bạn đã gửi khiếu nại cho sự kiện này rồi." });
        }

        await Dispute.create({
            eventId,
            userId: req.userId,
            reason,
            status: "open"
        });

        return res.status(201).json({ success: true, message: "Đã gửi khiếu nại thành công." });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi tạo khiếu nại.", error: error.message });
    }
};

//[POST] /organizer/events/:eventId/seating/mapping
export const mapTicketsToSections = async (req, res) => {
    try {
        const { eventId } = req.params;
        const { mappings } = req.body;

        const event = await Event.findById(eventId).populate("venueId");
        if (!event) return res.status(404).json({ success: false, message: "Sự kiện không tồn tại" });

        let chart = await SeatingChart.findOne({ eventId });
        if (!chart) {
            chart = await SeatingChart.create({ eventId });
        }

        let ticketTypeMap = {};
        if (mappings && mappings.length > 0) {
            const ticketTypeIds = mappings.map((m) => m.ticketTypeId);
            const ticketTypes = await TicketType.find({ _id: { $in: ticketTypeIds } });
            ticketTypes.forEach((tt) => {
                ticketTypeMap[tt._id.toString()] = tt;
            });

            const layout = event.useCustomSeating ? event.seatingLayout : event.venueId?.seatingLayout;
            const blocks = layout?.blocks || [];

            const zoneSeatCounts = {};
            blocks.forEach((block) => {
                Object.values(block.seats || {}).forEach((seat) => {
                    if (seat.status === "active" && seat.zoneId) {
                        zoneSeatCounts[seat.zoneId] = (zoneSeatCounts[seat.zoneId] || 0) + 1;
                    }
                });
            });

            const ticketMappedSeatCounts = {};
            for (const m of mappings) {
                if (m.ticketTypeId) {
                    const ttId = m.ticketTypeId.toString();
                    const seatsInZone = zoneSeatCounts[m.zoneId] || 0;
                    ticketMappedSeatCounts[ttId] = (ticketMappedSeatCounts[ttId] || 0) + seatsInZone;
                }
            }

            for (const ttId of Object.keys(ticketMappedSeatCounts)) {
                const tt = ticketTypeMap[ttId];
                if (!tt) continue;
                
                const totalMappedForTT = ticketMappedSeatCounts[ttId];
                const expectedQty = tt.totalQuantity !== undefined ? tt.totalQuantity : tt.quantity;

                if (tt.type === "standing" && totalMappedForTT > 0) {
                    return res.status(400).json({ success: false, message: `Lưu thất bại! Hạng vé ${tt.name} là VÉ ĐỨNG nên không thể gán vào khu vực có ghế ngồi.` });
                }

                if (tt.type === "seated") {
                    if (expectedQty !== totalMappedForTT) {
                        return res.status(400).json({ success: false, message: `Lưu thất bại! Tổng số ghế được gán trên sơ đồ (${totalMappedForTT}) không khớp với số lượng vé tạo ra của hạng vé ${tt.name} (${expectedQty}).` });
                    }
                }
            }
        }

        const oldSections = await Section.find({ chartId: chart._id });
        const newMappings = mappings || [];
        const layout = event.useCustomSeating ? event.seatingLayout : event.venueId?.seatingLayout;
        const blocks = layout?.blocks || [];

        // 1. Xử lý các Section cũ
        for (const oldSec of oldSections) {
            const newMapping = newMappings.find(m => m.zoneId === oldSec.zoneId);
            
            const oldRows = await Row.find({ sectionId: oldSec._id });
            const oldRowIds = oldRows.map(r => r._id);
            
            if (newMapping) {
                const tt = ticketTypeMap[newMapping.ticketTypeId?.toString()];
                if (!tt) continue;
                
                if (oldSec.ticketTypeId?.toString() !== newMapping.ticketTypeId?.toString()) {
                    const soldSeats = await Seat.countDocuments({ rowId: { $in: oldRowIds }, status: { $in: ["reserved", "sold", "held", "locked"] } });
                    if (soldSeats > 0) {
                        return res.status(400).json({ success: false, message: `Khu vực ${oldSec.name || oldSec.zoneId} đã có ghế được mua, không thể đổi sang hạng vé khác.` });
                    }
                    oldSec.ticketTypeId = newMapping.ticketTypeId;
                }
                
                oldSec.name = newMapping.sectionName || tt.name;
                oldSec.seatingType = tt.type === "seated" ? "reserved" : "general_admission";
                oldSec.capacity = (tt.totalQuantity !== undefined ? tt.totalQuantity : tt.quantity) || 0;
                oldSec.color = newMapping.color || "#cccccc";
                await oldSec.save();
                
                // Đồng bộ Seat records nếu seatingType là reserved
                if (oldSec.seatingType === "reserved") {
                    const layoutSeats = [];
                    for (const block of blocks) {
                        for (let r = 0; r < block.rows; r++) {
                            for (let c = 0; c < block.cols; c++) {
                                const seatData = block.seats[`${r}_${c}`];
                                if (seatData && seatData.status === "active" && seatData.zoneId === oldSec.zoneId) {
                                    layoutSeats.push({ blockId: block.id, r, c, label: `${block.id}_${r}_${c}` });
                                }
                            }
                        }
                    }
                    
                    const existingSeats = await Seat.find({ rowId: { $in: oldRowIds } });
                    const layoutSeatLabels = new Set(layoutSeats.map(s => s.label));
                    const existingSeatLabels = new Set(existingSeats.map(s => s.label));
                    
                    for (const seat of existingSeats) {
                        if (!layoutSeatLabels.has(seat.label)) {
                            if (["reserved", "sold", "held", "locked"].includes(seat.status)) {
                                return res.status(400).json({ success: false, message: `Ghế ${seat.label} đã có khách mua, không thể xóa khỏi sơ đồ.` });
                            }
                            await Seat.findByIdAndDelete(seat._id);
                        }
                    }
                    
                    const existingRowMap = {};
                    oldRows.forEach(r => existingRowMap[r.label] = r._id);
                    
                    for (const lSeat of layoutSeats) {
                        if (!existingSeatLabels.has(lSeat.label)) {
                            let rowId = existingRowMap[lSeat.blockId];
                            if (!rowId) {
                                const rowObj = await Row.create({ sectionId: oldSec._id, label: lSeat.blockId });
                                rowId = rowObj._id;
                                existingRowMap[lSeat.blockId] = rowId;
                            }
                            await Seat.create({ rowId: rowId, label: lSeat.label, status: "available" });
                        }
                    }
                }
            } else {
                // Section bị bỏ gán
                const soldSeats = await Seat.countDocuments({ rowId: { $in: oldRowIds }, status: { $in: ["reserved", "sold", "held", "locked"] } });
                if (soldSeats > 0) {
                    return res.status(400).json({ success: false, message: `Khu vực ${oldSec.name || oldSec.zoneId} đã có ghế được mua, không thể bỏ gán hạng vé.` });
                }
                await Seat.deleteMany({ rowId: { $in: oldRowIds } });
                await Row.deleteMany({ sectionId: oldSec._id });
                await Section.findByIdAndDelete(oldSec._id);
            }
        }

        // 2. Tạo mới các Section chưa có
        for (const m of newMappings) {
            const oldSec = oldSections.find(s => s.zoneId === m.zoneId);
            if (!oldSec) {
                const tt = ticketTypeMap[m.ticketTypeId?.toString()];
                if (!tt) continue;
                const seatingType = tt.type === "seated" ? "reserved" : "general_admission";

                const section = await Section.create({
                    chartId: chart._id,
                    zoneId: m.zoneId || null,
                    name: m.sectionName || tt.name,
                    ticketTypeId: m.ticketTypeId,
                    seatingType: seatingType,
                    capacity: (tt.totalQuantity !== undefined ? tt.totalQuantity : tt.quantity) || 0,
                    color: m.color || "#cccccc",
                });

                if (seatingType === "reserved") {
                    for (const block of blocks) {
                        const seatsInBlockForZone = [];
                        for (let r = 0; r < block.rows; r++) {
                            for (let c = 0; c < block.cols; c++) {
                                const seatData = block.seats[`${r}_${c}`];
                                if (seatData && seatData.status === "active" && seatData.zoneId === m.zoneId) {
                                    seatsInBlockForZone.push(`${block.id}_${r}_${c}`);
                                }
                            }
                        }

                        if (seatsInBlockForZone.length > 0) {
                            const rowObj = await Row.create({ sectionId: section._id, label: block.id });
                            const seatsToInsert = seatsInBlockForZone.map((label) => ({
                                rowId: rowObj._id,
                                label: label,
                                status: "available",
                            }));
                            await Seat.insertMany(seatsToInsert);
                        }
                    }
                }
            }
        }

        return res.status(200).json({ success: true, message: "Đã lưu map vé thành công." });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi lưu cấu hình map vé", error: error.message });
    }
};

//[POST] /organizer/events/:eventId/assign
export const assignEvent = async (req, res) => {
    try {
        const { eventId } = req.params;
        const { managerId } = req.body;
        const { orgId } = req.organizer;

        if (!managerId) return res.status(400).json({ success: false, message: "Vui lòng chọn nhân sự." });

        const event = await Event.findOne({ _id: eventId, orgId });
        if (!event) return res.status(404).json({ success: false, message: "Sự kiện không tồn tại." });

        const member = await OrganizerMember.findOne({
            orgId,
            userId: managerId,
            status: "active",
            role: { $in: ["manager", "owner"] },
        });
        if (!member)
            return res
                .status(400)
                .json({ success: false, message: "Nhân sự không tồn tại hoặc không có quyền quản lý." });

        const existing = await EventAssignment.findOne({ eventId, managerId });
        if (existing) return res.status(400).json({ success: false, message: "Nhân sự này đã được phân công." });

        await EventAssignment.create({ eventId, managerId });
        return res.status(200).json({ success: true, message: "Phân công sự kiện thành công." });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi phân công sự kiện", error: error.message });
    }
};

//[DELETE] /organizer/events/:eventId/assign/:userId
export const removeAssignEvent = async (req, res) => {
    try {
        const { eventId, userId } = req.params;
        const { orgId } = req.organizer;

        const event = await Event.findOne({ _id: eventId, orgId });
        if (!event) return res.status(404).json({ success: false, message: "Sự kiện không tồn tại." });

        const assignment = await EventAssignment.findOne({ eventId, managerId: userId });
        if (!assignment)
            return res
                .status(404)
                .json({ success: false, message: "Nhân sự này chưa được phân công quản lý sự kiện này." });

        await EventAssignment.deleteOne({ _id: assignment._id });
        return res.status(200).json({ success: true, message: "Gỡ phân công thành công." });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi gỡ phân công", error: error.message });
    }
};

//[GET] /organizer/events/:eventId/assignees
export const getAssignees = async (req, res) => {
    try {
        const { eventId } = req.params;
        const { orgId } = req.organizer;

        const event = await Event.findOne({ _id: eventId, orgId });
        if (!event) return res.status(404).json({ success: false, message: "Sự kiện không tồn tại." });

        const assignments = await EventAssignment.find({ eventId }).populate("managerId", "full_name email avatarUrl");

        return res
            .status(200)
            .json({
                success: true,
                data: assignments.map((a) => ({
                    userId: a.managerId?._id,
                    fullName: a.managerId?.full_name,
                    email: a.managerId?.email,
                    avatarUrl: a.managerId?.avatarUrl,
                    assignedAt: a.assignedAt,
                    status: a.status,
                })),
            });
    } catch (error) {
        return res
            .status(500)
            .json({ success: false, message: "Lỗi lấy danh sách người được phân công.", error: error.message });
    }
};

//[DELETE] /organizer/events/:eventId/draft
export const deleteDraftEvent = async (req, res) => {
    try {
        const { eventId } = req.params;
        const { orgId } = req.organizer;

        const event = await Event.findOne({ _id: eventId, orgId });
        if (!event) return res.status(404).json({ success: false, message: "Sự kiện không tồn tại." });

        if (event.status !== "draft") {
            return res.status(400).json({ success: false, message: "Chỉ được xoá sự kiện ở trạng thái Nháp (Draft)." });
        }

        await Promise.all([
            EventArtist.deleteMany({ eventId }),
            TicketType.deleteMany({ eventId }),
            SeatingChart.deleteMany({ eventId }),
            PromoCode.deleteMany({ eventId }),
            EventAssignment.deleteMany({ eventId }),
        ]);

        await Event.deleteOne({ _id: eventId });

        return res.status(200).json({ success: true, message: "Xoá sự kiện bản nháp thành công." });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi khi xoá sự kiện.", error: error.message });
    }
};

//[GET] /organizer/events/:eventId/guest-list
export const getGuestList = async (req, res) => {
    try {
        const { eventId } = req.params;
        const guests = await GuestList.find({ eventId }).populate("ticketTypeId", "name price").sort({ createdAt: -1 });
        return res.status(200).json({ success: true, data: guests });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi lấy danh sách khách mời", error: error.message });
    }
};

//[POST] /organizer/events/:eventId/guest-list/:guestId/issue
export const issueGuestTicket = async (req, res) => {
    try {
        const { eventId, guestId } = req.params;
        const guest = await GuestList.findOne({ _id: guestId, eventId }).populate("ticketTypeId");
        if (!guest) return res.status(404).json({ success: false, message: "Khách mời không tồn tại" });
        if (guest.ticketIssued)
            return res.status(400).json({ success: false, message: "Vé đã được phát hành cho khách mời này" });

        const event = await Event.findById(eventId);
        if (!event) return res.status(404).json({ success: false, message: "Sự kiện không tồn tại" });

        let user = await User.findOne({ email: guest.email });
        if (!user) {
            user = await User.create({
                full_name: guest.name,
                email: guest.email,
                phone: guest.phone || "",
                password: "GuestUserNoPassword123!",
                role: "customer",
                status: "active",
                isGuestAccount: true,
            });
        }

        const ticketCode = `GUEST-${eventId.toString().slice(-4).toUpperCase()}-${Date.now().toString().slice(-6)}`;
        const qrData = JSON.stringify({ ticketCode, eventId });
        const qrCodeUrl = await QRCode.toDataURL(qrData);

        const totpSecret = authenticator.generateSecret();
        const ticket = await Ticket.create({
            userId: user._id,
            eventId,
            ticketTypeId: guest.ticketTypeId._id,
            seat: "Khu vực tự do dành cho Khách mời (Không đánh số)",
            ticketCode,
            qrCodeUrl,
            totpSecret,
            status: "active",
        });

        guest.ticketIssued = true;
        guest.invitationSent = true;
        guest.ticketId = ticket._id;
        await guest.save();

        await sendGuestTicketEmail(guest.email, event.name, guest.ticketTypeId.name, ticketCode, qrCodeUrl, guest.name);

        return res.status(200).json({ success: true, message: "Phát hành vé thành công" });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi phát hành vé", error: error.message });
    }
};

//[POST] /organizer/events/:eventId/guest-list/:guestId/revoke
export const revokeGuestTicket = async (req, res) => {
    try {
        const { eventId, guestId } = req.params;
        const { reason } = req.body;

        if (!reason || reason.trim() === "") {
            return res.status(400).json({ success: false, message: "Vui lòng cung cấp lý do thu hồi vé" });
        }

        const guest = await GuestList.findOne({ _id: guestId, eventId });
        if (!guest) return res.status(404).json({ success: false, message: "Khách mời không tồn tại" });
        if (!guest.ticketIssued || !guest.ticketId)
            return res.status(400).json({ success: false, message: "Khách mời này chưa được phát hành vé" });

        const event = await Event.findById(eventId);

        await Ticket.findByIdAndUpdate(guest.ticketId, { status: "cancelled", cancellationReason: reason });

        guest.ticketIssued = false;
        guest.ticketId = null;
        await guest.save();

        if (event) {
            await sendRevokeGuestTicketEmail(guest.email, event.name, guest.name, reason);
        }

        return res.status(200).json({ success: true, message: "Thu hồi vé thành công" });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi thu hồi vé", error: error.message });
    }
};

//[POST] /organizer/events/:eventId/guest-list/:guestId/resend
export const resendGuestTicket = async (req, res) => {
    try {
        const { eventId, guestId } = req.params;
        const guest = await GuestList.findOne({ _id: guestId, eventId }).populate("ticketTypeId");
        if (!guest || !guest.ticketIssued || !guest.ticketId)
            return res.status(400).json({ success: false, message: "Khách mời chưa có vé" });

        const event = await Event.findById(eventId);
        const ticket = await Ticket.findById(guest.ticketId);

        if (!ticket) return res.status(404).json({ success: false, message: "Không tìm thấy dữ liệu vé" });

        await sendGuestTicketEmail(
            guest.email,
            event.name,
            guest.ticketTypeId.name,
            ticket.ticketCode,
            ticket.qrCodeUrl,
            guest.name,
        );

        return res.status(200).json({ success: true, message: "Đã gửi lại vé qua email" });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi gửi lại vé", error: error.message });
    }
};

//[DELETE] /organizer/events/:eventId/guest-list/:guestId
export const deleteGuest = async (req, res) => {
    try {
        const { eventId, guestId } = req.params;
        const guest = await GuestList.findOne({ _id: guestId, eventId });
        if (!guest) return res.status(404).json({ success: false, message: "Không tìm thấy khách" });
        if (guest.ticketIssued)
            return res
                .status(400)
                .json({ success: false, message: "Không thể xóa khách mời đã phát hành vé. Hãy thu hồi vé trước." });

        await GuestList.findByIdAndDelete(guestId);
        return res.status(200).json({ success: true, message: "Xóa khách mời thành công" });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi xóa khách mời", error: error.message });
    }
};

//[POST] /organizer/events/:eventId/revoke-publish
export const revokePublishRequest = async (req, res) => {
    try {
        const { eventId } = req.params;
        const { orgId } = req.organizer;

        const event = await Event.findOne({ _id: eventId, orgId });
        if (!event)
            return res
                .status(404)
                .json({ success: false, message: "Không tìm thấy sự kiện hoặc không có quyền thao tác." });

        if (event.status !== "pending") {
            return res
                .status(400)
                .json({
                    success: false,
                    message: "Chỉ có thể rút yêu cầu xuất bản khi sự kiện đang ở trạng thái chờ duyệt.",
                });
        }

        event.status = "draft";
        event.updatedAt = Date.now();
        await event.save();

        const depositTransaction = await OrgWalletTransaction.findOne({
            orgId,
            eventId,
            type: "event_deposit",
            status: "success",
        }).sort({ createdAt: -1 });

        if (depositTransaction) {
            const refundAmount = Math.abs(depositTransaction.amount);

            await Organization.findByIdAndUpdate(orgId, { $inc: { walletBalance: refundAmount } });

            await OrgWalletTransaction.create({
                orgId,
                eventId,
                amount: refundAmount,
                type: "deposit_refund",
                status: "success",
                referenceId: eventId,
                description: `Hoàn trả phí ký quỹ do rút yêu cầu xuất bản sự kiện: ${event.name}`,
            });
        }

        await AuditLog.create({
            actor_id: req.userId,
            action: "revoke_publish_request",
            target_type: "Event",
            target_id: event._id,
            reason: "Thu hồi yêu cầu duyệt sự kiện",
        });

        return res.status(200).json({ success: true, message: "Đã rút lại yêu cầu xuất bản sự kiện thành công." });
    } catch (error) {
        return res
            .status(500)
            .json({ success: false, message: "Lỗi hệ thống khi rút yêu cầu xuất bản", error: error.message });
    }
};

// [PUT] /api/events/:eventId/gates
export const updateGates = async (req, res) => {
    try {
        const { eventId } = req.params;
        const { gates } = req.body;

        if (!Array.isArray(gates)) {
            return res.status(400).json({ success: false, message: "Danh sách cổng không hợp lệ." });
        }

        const event = await Event.findById(eventId);
        if (!event) return res.status(404).json({ success: false, message: "Sự kiện không tồn tại." });

        event.gates = gates;
        await event.save();

        return res
            .status(200)
            .json({ success: true, message: "Cập nhật danh sách cổng thành công.", gates: event.gates });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi cập nhật danh sách cổng", error: error.message });
    }
};

// [PUT] /api/events/:eventId/staff-assignment
export const updateStaffAssignment = async (req, res) => {
    try {
        const { eventId } = req.params;
        const { assignedStaff } = req.body;

        if (!Array.isArray(assignedStaff)) {
            return res.status(400).json({ success: false, message: "Danh sách phân công không hợp lệ." });
        }

        const event = await Event.findById(eventId);
        if (!event) return res.status(404).json({ success: false, message: "Sự kiện không tồn tại." });

        event.assignedStaff = assignedStaff;
        await event.save();

        return res
            .status(200)
            .json({
                success: true,
                message: "Cập nhật phân công nhân viên thành công.",
                assignedStaff: event.assignedStaff,
            });
    } catch (error) {
        return res
            .status(500)
            .json({ success: false, message: "Lỗi cập nhật phân công nhân viên", error: error.message });
    }
};
