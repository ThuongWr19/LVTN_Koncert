import {
    Event,
    TicketType,
    SeatingChart,
    PromoCode,
    GuestList,
    EventArtist,
    Section,
    Row,
    Seat,
} from "../events/event.model.js";
import { Venue, Category, SystemSetting } from "../admin/admin.model.js";
import { Artist, FollowArtist } from "../artists/artist.model.js";
import { Organization, FollowOrganization } from "../organizers/organizer.model.js";
import mongoose from "mongoose";

// [GET] /api/public/settings
export const getPublicSettings = async (req, res) => {
    try {
        const settings = await SystemSetting.findOne();
        res.status(200).json({
            success: true,
            data: {
                ticketHoldTime: settings?.ticketHoldTime || 10,
                paymentTime: settings?.paymentTime || 15,
                eventDepositFee: settings?.eventDepositFee ?? 500000
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, message: "Lỗi lấy cấu hình" });
    }
};

// [GET] /api/public/events
export const getPublicEvents = async (req, res) => {
    try {
        const {
            page = 1,
            limit = 10,
            upcomming = "",
            past = "",
            keyword = "",
            featured = "false",
            categoryId = "",
            venue = "",
            dateFrom = "",
            dateTo = "",
        } = req.query;
        const parsedPage = parseInt(page);
        const parsedLimit = parseInt(limit);
        const skip = (parsedPage - 1) * parsedLimit;

        const now = new Date();
        let query = { status: { $in: ["published", "completed"] } };

        let sortObj = { startDate: 1 };
        
        if (upcomming === "true") {
            query.startDate = { $gte: now };
        } else if (past === "true") {
            query.endDate = { $lt: now };
        } else {
            sortObj = { createdAt: -1 };
            query.endDate = { $gte: now }; 
        }

        if (featured === "true") {
            query.isFeatured = true;
            query.featuredUntil = { $gte: now };
            sortObj = { featuredUntil: -1 };
        }

        if (keyword) {
            const regex = new RegExp(keyword, "i");

            const matchedArtists = await Artist.find({ name: regex }).select("_id");
            const artistIds = matchedArtists.map((a) => a._id);
            const matchedEventArtists = await EventArtist.find({ artistId: { $in: artistIds } }).select("eventId");
            const eventIdsFromArtist = matchedEventArtists.map((ea) => ea.eventId);

            const matchedOrgs = await Organization.find({ name: regex }).select("_id");
            const orgIds = matchedOrgs.map((o) => o._id);

            const matchedVenues = await Venue.find({ name: regex }).select("_id");
            const venueIds = matchedVenues.map((v) => v._id);

            query.$or = [
                { name: regex },
                { _id: { $in: eventIdsFromArtist } },
                { orgId: { $in: orgIds } },
                { venueId: { $in: venueIds } }
            ];
        }
        if (categoryId) query.categoryId = categoryId;
        if (venue) query.venueId = venue;
        if (dateFrom || dateTo) {
            query.startDate = {};
            if (dateFrom) query.startDate.$gte = new Date(dateFrom);
            if (dateTo) query.startDate.$lte = new Date(dateTo);
        }

        const events = await Event.find(query)
            .populate("venueId", "name address city")
            .sort(sortObj)
            .skip(skip)
            .limit(parsedLimit)
            .lean();

        const eventIds = events.map((e) => e._id);
        let minPriceMap = {};
        if (eventIds.length) {
            const ticketTypes = await TicketType.aggregate([
                { $match: { eventId: { $in: eventIds }, status: "available" } },
                { $group: { _id: "$eventId", minPrice: { $min: "$price" } } },
            ]);
            ticketTypes.forEach((item) => {
                minPriceMap[item._id.toString()] = item.minPrice;
            });
        }

        const formattedEvents = events.map((event) => ({
            _id: event._id,
            slug: event.slug,
            name: event.name,
            imageUrl: event.imageUrl || "default-event.jpg",
            startDate: event.startDate,
            endDate: event.endDate,
            venue: event.venueId?.name || "Đang cập nhật",
            minPrice: minPriceMap[event._id.toString()] || 0,
            isFeatured: event.isFeatured,
        }));

        const total = await Event.countDocuments(query);

        return res
            .status(200)
            .json({
                success: true,
                data: {
                    events: formattedEvents,
                    total,
                    page: parsedPage,
                    limit: parsedLimit,
                    totalPages: Math.ceil(total / parsedLimit),
                },
            });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi server", error: error.message });
    }
};

export const getEventDetail = async (req, res) => {
    try {
        const { eventId } = req.params;
        const isObjectId = mongoose.Types.ObjectId.isValid(eventId);
        const query = isObjectId ? { _id: eventId } : { slug: eventId };

        const event = await Event.findOne(query).populate("venueId").populate("orgId");
        if (!event) {
            return res.status(404).json({ success: false, message: "Sự kiện không tồn tại." });
        }
        
        const actualEventId = event._id.toString();
        
        const eventObj = event.toObject();
        if (!eventObj.useCustomSeating && eventObj.venueId) {
            eventObj.seatingLayout = eventObj.venueId.seatingLayout;
        }

        const ticketTypes = await TicketType.find({ eventId: actualEventId, status: "available" });
        const seatingChart = await SeatingChart.findOne({ eventId: actualEventId });
        const promos = await PromoCode.find({ eventId: actualEventId });

        let sections = [];
        let seats = [];
        if (seatingChart) {
            sections = await Section.find({ chartId: seatingChart._id }).lean();
            const sectionIds = sections.map((s) => s._id);
            const rows = await Row.find({ sectionId: { $in: sectionIds } }).lean();
            const rowIds = rows.map((r) => r._id);
            const rawSeats = await Seat.find({ rowId: { $in: rowIds } }).lean();

            const rowMap = {};
            rows.forEach((r) => {
                rowMap[r._id.toString()] = r.label;
            });

            seats = rawSeats
                .map((s) => {
                    if (eventObj.seatingLayout && eventObj.seatingLayout.blocks) {
                        return { id: s.label, status: s.status, _id: s._id, price: s.price, heldBy: s.heldBy };
                    }
                    const rowLabel = rowMap[s.rowId.toString()];
                    if (!rowLabel) return null;
                    const rowIdx = rowLabel.charCodeAt(0) - 65;
                    const colIdx = parseInt(isNaN(s.label.charAt(0)) ? s.label.substring(1) : s.label) - 1;
                    return { id: `${rowIdx}_${colIdx}`, status: s.status, _id: s._id, price: s.price, heldBy: s.heldBy };
                })
                .filter(Boolean);
        }

        const eventArtists = await EventArtist.find({ eventId: actualEventId }).populate("artistId");
        const artists = eventArtists.map((ea) => ea.artistId).filter(Boolean);

        return res
            .status(200)
            .json({ success: true, data: { event: eventObj, ticketTypes, seatingChart, sections, seats, promos, artists } });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi lấy chi tiết sự kiện.", error: error.message });
    }
};

// [GET] /api/public/categories
export const getPublicCategories = async (req, res) => {
    try {
        const categories = await Category.find().select("_id name").lean();
        return res.status(200).json({ success: true, data: categories });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

// [GET] /api/public/venues
export const getPublicVenues = async (req, res) => {
    try {
        const venues = await Venue.find().select("_id name city imageUrl capacity address").lean();
        return res.status(200).json({ success: true, data: venues });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

// [GET] /api/public/venues/:id
export const getPublicVenueDetail = async (req, res) => {
    try {
        const { id } = req.params;
        const venue = await Venue.findById(id).populate("category", "name").lean();
        if (!venue) {
            return res.status(404).json({ success: false, message: "Venue not found" });
        }
        return res.status(200).json({ success: true, data: venue });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

export const getPublicArtists = async (req, res) => {
    try {
        const { limit = 12, keyword = "" } = req.query;

        const matchStage = keyword ? { $match: { name: { $regex: keyword, $options: "i" } } } : { $match: {} };

        const artists = await Artist.aggregate([
            matchStage,
            { $lookup: { from: "followartists", localField: "_id", foreignField: "artistId", as: "followers" } },
            { $lookup: { from: "eventartists", localField: "_id", foreignField: "artistId", as: "events" } },
            { $addFields: { followerCount: { $size: "$followers" }, eventCount: { $size: "$events" } } },
            { $project: { followers: 0, events: 0 } },
            { $sort: { followerCount: -1, eventCount: -1, createdAt: -1 } },
            { $limit: parseInt(limit) },
        ]);

        return res.status(200).json({ success: true, data: artists });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

// [GET] /api/public/artists/:id
export const getPublicArtistDetail = async (req, res) => {
    try {
        const { id } = req.params;
        const artist = await Artist.findById(id).lean();
        if (!artist) {
            return res.status(404).json({ success: false, message: "Không tìm thấy nghệ sĩ" });
        }

        const followerCount = await FollowArtist.countDocuments({ artistId: new mongoose.Types.ObjectId(id) });
        artist.followerCount = followerCount;

        const eventArtists = await EventArtist.find({ artistId: new mongoose.Types.ObjectId(id) }).lean();
        const eventIds = eventArtists.map((ea) => ea.eventId);
        const events = await Event.find({ _id: { $in: eventIds }, status: { $in: ["published", "completed"] } })
            .populate("venueId", "name address city")
            .sort({ startDate: 1 })
            .lean();

        let minPriceMap = {};
        if (eventIds.length) {
            const ticketTypes = await TicketType.aggregate([
                { $match: { eventId: { $in: eventIds }, status: "available" } },
                { $group: { _id: "$eventId", minPrice: { $min: "$price" } } },
            ]);
            ticketTypes.forEach((item) => {
                minPriceMap[item._id.toString()] = item.minPrice;
            });
        }

        const formattedEvents = events.map((event) => ({
            _id: event._id,
            slug: event.slug,
            name: event.name,
            imageUrl: event.imageUrl || "default-event.jpg",
            startDate: event.startDate,
            endDate: event.endDate,
            venue: event.venueId?.name || "Đang cập nhật",
            minPrice: minPriceMap[event._id.toString()] || 0,
            isFeatured: event.isFeatured,
        }));

        return res.status(200).json({ success: true, data: { artist, events: formattedEvents } });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

// [GET] /api/public/organizers/:id
export const getPublicOrganizerDetail = async (req, res) => {
    try {
        const { id } = req.params;
        const org = await Organization.findById(id).lean();
        if (!org) {
            return res.status(404).json({ success: false, message: "Không tìm thấy ban tổ chức" });
        }

        const followerCount = await FollowOrganization.countDocuments({ orgId: new mongoose.Types.ObjectId(id) });
        org.followerCount = followerCount;

        const events = await Event.find({ orgId: id, status: { $in: ["published", "completed"] } })
            .populate("venueId", "name address city")
            .sort({ startDate: 1 })
            .lean();

        let minPriceMap = {};
        if (events.length > 0) {
            const eventIds = events.map((e) => e._id);
            const ticketTypes = await TicketType.aggregate([
                { $match: { eventId: { $in: eventIds }, status: "available" } },
                { $group: { _id: "$eventId", minPrice: { $min: "$price" } } },
            ]);
            ticketTypes.forEach((item) => {
                minPriceMap[item._id.toString()] = item.minPrice;
            });
        }

        const formattedEvents = events.map((event) => ({
            _id: event._id,
            slug: event.slug,
            name: event.name,
            imageUrl: event.imageUrl || "default-event.jpg",
            startDate: event.startDate,
            endDate: event.endDate,
            venue: event.venueId?.name || "Đang cập nhật",
            minPrice: minPriceMap[event._id.toString()] || 0,
            isEventAvailable: new Date(event.endDate) > new Date(),
        }));

        return res.status(200).json({ success: true, data: { ...org, events: formattedEvents } });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

// [GET] /api/public/organizers
export const getPublicOrganizers = async (req, res) => {
    try {
        const { limit = 10, keyword = "" } = req.query;
        const parsedLimit = parseInt(limit);

        const matchStage = keyword ? { $match: { name: { $regex: keyword, $options: "i" } } } : { $match: {} };

        const organizers = await Organization.aggregate([
            matchStage,
            { $lookup: { from: "events", localField: "_id", foreignField: "orgId", as: "events" } },
            { $lookup: { from: "followorganizations", localField: "_id", foreignField: "orgId", as: "followers" } },
            { $addFields: { eventCount: { $size: "$events" }, followerCount: { $size: "$followers" } } },
            { $project: { events: 0, followers: 0 } },
            { $sort: { eventCount: -1 } },
            { $limit: parsedLimit },
        ]);

        return res.status(200).json({ success: true, data: organizers });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

// [GET] /api/public/events/:eventId/reviews
export const getEventReviews = async (req, res) => {
    try {
        const { eventId } = req.params;
        
        let actualEventId = eventId;
        const isObjectId = mongoose.Types.ObjectId.isValid(eventId);
        if (!isObjectId) {
            const event = await Event.findOne({ slug: eventId }).select("_id");
            if (!event) return res.status(404).json({ success: false, message: "Sự kiện không tồn tại." });
            actualEventId = event._id.toString();
        }

        const { page = 1, limit = 10 } = req.query;
        const skip = (parseInt(page) - 1) * parseInt(limit);
        const { Review } = await import("../events/event.model.js");
        
        const reviews = await Review.find({ eventId: actualEventId })
            .populate("userId", "full_name avatarUrl")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(parseInt(limit));
            
        const total = await Review.countDocuments({ eventId: actualEventId });
        
        const aggResult = await Review.aggregate([
            { $match: { eventId: new mongoose.Types.ObjectId(actualEventId) } },
            { $group: { _id: null, avgRating: { $avg: "$rating" }, count: { $sum: 1 } } }
        ]);
        
        const stats = aggResult.length > 0 ? {
            averageRating: Number(aggResult[0].avgRating.toFixed(1)),
            totalReviews: aggResult[0].count
        } : { averageRating: 0, totalReviews: 0 };
        
        return res.status(200).json({ 
            success: true, 
            data: {
                reviews,
                stats,
                pagination: {
                    total,
                    page: parseInt(page),
                    totalPages: Math.ceil(total / parseInt(limit))
                }
            }
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};
