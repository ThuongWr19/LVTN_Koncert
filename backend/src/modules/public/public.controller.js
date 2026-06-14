import { Event, TicketType, SeatingChart, PromoCode, GuestList, EventArtist, Section } from "../events/event.model.js";
import { Venue, Category } from "../admin/admin.model.js";
import { Artist } from "../artists/artist.model.js";
import { Organization } from "../organizers/organizer.model.js";
import { User } from "../users/user.model.js";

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

        if (keyword) query.name = { $regex: keyword, $options: "i" };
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
        const event = await Event.findById(eventId).populate("venueId");

        const ticketTypes = await TicketType.find({ eventId, status: { $ne: "hidden" } });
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
        const { limit = 12 } = req.query;
        const artists = await Artist.find().sort({ createdAt: -1 }).limit(parseInt(limit)).lean();
        return res.status(200).json({ success: true, data: artists });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

export const getPublicOrganizers = async (req, res) => {
    try {
        const { limit = 12 } = req.query;
        const organizers = await Organization.find({ status: "approved" }).sort({ createdAt: -1 }).limit(parseInt(limit)).lean();
        return res.status(200).json({ success: true, data: organizers });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

export const getArtistDetail = async (req, res) => {
    try {
        const { id } = req.params;
        const artist = await Artist.findById(id).lean();
        if (!artist) return res.status(404).json({ success: false, message: "Không tìm thấy nghệ sĩ" });
        
        const followerCount = await User.countDocuments({ followedArtists: id });
        artist.followerCount = followerCount;

        const eventArtists = await EventArtist.find({ artistId: id }).lean();
        const eventIds = eventArtists.map((ea) => ea.eventId);
        
        const events = await Event.find({ _id: { $in: eventIds }, status: "published" })
            .populate("venueId", "name address city")
            .sort({ startDate: -1 })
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

        return res.status(200).json({ success: true, data: { artist, events: formattedEvents } });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

export const getOrganizerDetail = async (req, res) => {
    try {
        const { id } = req.params;
        const organizer = await Organization.findById(id).lean();
        if (!organizer) return res.status(404).json({ success: false, message: "Không tìm thấy ban tổ chức" });
        
        const events = await Event.find({ orgId: id, status: "published" })
            .populate("venueId", "name address city")
            .sort({ startDate: -1 })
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

        organizer.events = formattedEvents;
        
        return res.status(200).json({ success: true, data: organizer });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};
