import { Event, TicketType, SeatingChart, PromoCode, GuestList, EventArtist, Section, Row, Seat } from "../events/event.model.js";
import { Venue, Category } from "../admin/admin.model.js";
import { Artist, FollowArtist } from "../artists/artist.model.js";
import { Organization } from "../organizers/organizer.model.js";
import mongoose from "mongoose";

// [GET] /api/public/events
export const getPublicEvents = async (req, res) => {
    try {
        const { page = 1, limit = 10, upcomming = "", keyword = "", featured = "false", categoryId = "", dateFrom = "", dateTo = "" } = req.query;
        const parsedPage = parseInt(page);
        const parsedLimit = parseInt(limit);
        const skip = (parsedPage - 1) * parsedLimit;

        const now = new Date();
        let query = { status: "published" };

        let sortObj = { startDate: 1 };
        if (featured === "true") {
            query.isFeatured = true;
        } else if (upcomming === "true") {
            query.startDate = { $gte: now };
        } else {
            sortObj = { createdAt: -1 };
        }

        if (keyword) {
            const regex = new RegExp(keyword, "i");

            // 1. Find matched Artists
            const matchedArtists = await Artist.find({ name: regex }).select("_id");
            const artistIds = matchedArtists.map(a => a._id);
            const matchedEventArtists = await EventArtist.find({ artistId: { $in: artistIds } }).select("eventId");
            const eventIdsFromArtist = matchedEventArtists.map(ea => ea.eventId);

            // 2. Find matched Organizers
            const matchedOrgs = await Organization.find({ name: regex }).select("_id");
            const orgIds = matchedOrgs.map(o => o._id);

            // 3. Update query to include name, orgId, or eventIds from artists
            query.$or = [
                { name: regex },
                { _id: { $in: eventIdsFromArtist } },
                { orgId: { $in: orgIds } }
            ];
        }
        if (categoryId) query.categoryId = categoryId;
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

//[GET] /public/events/:eventId
export const getEventDetail = async (req, res) => {
    try {
        const { eventId } = req.params;
        const event = await Event.findById(eventId).populate("venueId").populate("orgId");

        const ticketTypes = await TicketType.find({ eventId, status: { $ne: "hidden" } });
        const seatingChart = await SeatingChart.findOne({ eventId });
        const promos = await PromoCode.find({ eventId });

        let sections = [];
        let seats = [];
        if (seatingChart) {
            sections = await Section.find({ chartId: seatingChart._id }).lean();
            const sectionIds = sections.map((s) => s._id);
            const rows = await Row.find({ sectionId: { $in: sectionIds } }).lean();
            const rowIds = rows.map((r) => r._id);
            const rawSeats = await Seat.find({ rowId: { $in: rowIds } }).lean();
            
            // Map seats to row_col format for frontend
            const rowMap = {};
            rows.forEach(r => { rowMap[r._id.toString()] = r.label; });

            seats = rawSeats.map(s => {
                const rowLabel = rowMap[s.rowId.toString()];
                if (!rowLabel) return null;
                const rowIdx = rowLabel.charCodeAt(0) - 65;
                const colIdx = parseInt(isNaN(s.label.charAt(0)) ? s.label.substring(1) : s.label) - 1;
                return {
                    id: `${rowIdx}_${colIdx}`,
                    status: s.status,
                    _id: s._id,
                    price: s.price
                };
            }).filter(Boolean);
        }

        const eventArtists = await EventArtist.find({ eventId }).populate("artistId");
        const artists = eventArtists.map((ea) => ea.artistId).filter(Boolean);

        return res
            .status(200)
            .json({ success: true, data: { event, ticketTypes, seatingChart, sections, seats, promos, artists } });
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

export const getPublicArtists = async (req, res) => {
    try {
        const { limit = 12, keyword = "" } = req.query;

        const matchStage = keyword ? { $match: { name: { $regex: keyword, $options: "i" } } } : { $match: {} };

        const artists = await Artist.aggregate([
            matchStage,
            {
                $lookup: {
                    from: "followartists",
                    localField: "_id",
                    foreignField: "artistId",
                    as: "followers"
                }
            },
            {
                $lookup: {
                    from: "eventartists",
                    localField: "_id",
                    foreignField: "artistId",
                    as: "events"
                }
            },
            {
                $addFields: {
                    followerCount: { $size: "$followers" },
                    eventCount: { $size: "$events" }
                }
            },
            {
                $project: {
                    followers: 0,
                    events: 0
                }
            },
            {
                $sort: { followerCount: -1, eventCount: -1, createdAt: -1 }
            },
            {
                $limit: parseInt(limit)
            }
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
        const events = await Event.find({ _id: { $in: eventIds }, status: "published" })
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
            name: event.name,
            imageUrl: event.imageUrl || "default-event.jpg",
            startDate: event.startDate,
            endDate: event.endDate,
            venue: event.venueId?.name || "Đang cập nhật",
            minPrice: minPriceMap[event._id.toString()] || 0,
            isFeatured: event.isFeatured,
        }));

        return res.status(200).json({
            success: true,
            data: {
                artist,
                events: formattedEvents
            }
        });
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

        const events = await Event.find({ orgId: id, status: "published" })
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
            name: event.name,
            imageUrl: event.imageUrl || "default-event.jpg",
            startDate: event.startDate,
            endDate: event.endDate,
            venue: event.venueId?.name || "Đang cập nhật",
            minPrice: minPriceMap[event._id.toString()] || 0,
            isEventAvailable: new Date(event.endDate) > new Date()
        }));

        return res.status(200).json({
            success: true,
            data: {
                ...org,
                events: formattedEvents
            }
        });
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
            {
                $lookup: {
                    from: "events",
                    localField: "_id",
                    foreignField: "orgId",
                    as: "events"
                }
            },
            {
                $addFields: {
                    eventCount: { $size: "$events" }
                }
            },
            {
                $project: {
                    events: 0
                }
            },
            { $sort: { eventCount: -1 } },
            { $limit: parsedLimit }
        ]);

        return res.status(200).json({ success: true, data: organizers });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};
