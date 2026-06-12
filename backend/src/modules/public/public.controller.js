import { Event, TicketType, SeatingChart, PromoCode, GuestList, EventArtist, Section } from "../events/event.model.js";
import { Venue, Category } from "../admin/admin.model.js";

// [GET] /api/public/events
export const getPublicEvents = async (req, res) => {
    try {
        const { page = 1, limit = 10, upcomming = "true", keyword = "", featured = "false" } = req.query;
        const parsedPage = parseInt(page);
        const parsedLimit = parseInt(limit);
        const skip = (parsedPage - 1) * parsedLimit;

        const now = new Date();
        let query = { status: "published" };

        if (featured === "true") query.isFeatured = true;
        else if (upcomming === "true") query.startDate = { $gte: now };
        if (keyword) query.name = { $regex: keyword, $options: "1" };

        const events = await Event.find(query)
            .populate("venueId", "name address city")
            .sort({ startDate: 1 })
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
        const venues = await Venue.find().select("_id name city").lean();
        return res.status(200).json({ success: true, data: venues });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};
