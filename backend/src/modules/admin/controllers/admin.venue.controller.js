import { Venue, Category } from "../admin.model.js";
import { Event } from "../../events/event.model.js";

const isValidCoordinate = (lat, lon) => {
    const latitude = parseFloat(lat);
    const longitude = parseFloat(lon);
    if (isNaN(latitude) || isNaN(longitude)) return false;
    if (latitude < -90 || latitude > 90) return false;
    if (longitude < -180 || longitude > 180) return false;
    return true;
};

// [GET] /api/admin/venues
export const getVenues = async (req, res) => {
    try {
        const { keyword, page = 1, limit = 10 } = req.query;
        const parsedPage = parseInt(page);
        const parsedLimit = parseInt(limit);
        const skip = (parsedPage - 1) * parsedLimit;
        const query = {};
        if (keyword) {
            query.$or = [
                { name: { $regex: keyword, $options: "i" } },
                { address: { $regex: keyword, $options: "i" } },
                { city: { $regex: keyword, $options: "i" } },
            ];
        }

        const venues = await Venue.find(query)
            .populate("category", "name")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(parsedLimit);
        const total = await Venue.countDocuments(query);

        return res.status(200).json({ success: true, data: { venues, total } });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi server:", error: error.message });
    }
}

// [POST] /api/admin/venues
export const createVenue = async (req, res) => {
    try {
        const { name, category, address, city, latitude, longitude, capacity, facilities } = req.body;
        if (!name || !address || !city) {
            return res.status(400).json({ success: false, message: "Vui lòng nhập đầy đủ thông tin." });
        }

        if (latitude || longitude) {
            if (!latitude || !longitude || !isValidCoordinate(latitude, longitude)) {
                return res.status(400).json({ success: false, message: "Tọa độ không hợp lệ." });
            }
        }
        const imageUrl = req.file ? req.file.path : req.body.imageUrl || "";

        let parsedFacilities = null;
        if (facilities) {
            try {
                parsedFacilities = typeof facilities === "string" ? JSON.parse(facilities) : facilities;
            } catch (error) {
                return res.status(400).json({ success: false, message: "Facilities phải là định dạng JSON hợp lệ." });
            }
        }

        const venue = await Venue.create({
            name,
            category,
            address,
            city,
            latitude: latitude ? parseFloat(latitude) : undefined,
            longitude: longitude ? parseFloat(longitude) : undefined,
            capacity: capacity ? parseInt(capacity) : undefined,
            facilities: parsedFacilities,
            imageUrl,
        });

        return res.status(201).json({ success: true, data: { venueId: venue._id } });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi server:", error: error.message });
    }
}

// [GET] /api/admin/venues/:id
export const getVenueById = async (req, res) => {
    try {
        const { id } = req.params;
        const venue = await Venue.findById(id).populate("category", "name");
        if (!venue) {
            return res.status(404).json({ success: false, message: "VENUE_NOT_FOUND" });
        }
        return res.status(200).json({ success: true, data: venue });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi server:", error: error.message });
    }
}

// [PUT] /api/admin/venues/:id
export const updateVenue = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, category, address, city, latitude, longitude, capacity, facilities, imageUrl, seatingLayout } =
            req.body;

        const venue = await Venue.findById(id);
        if (!venue) {
            return res.status(404).json({ success: false, message: "VENUE_NOT_FOUND" });
        }

        if (latitude !== undefined || longitude !== undefined) {
            const latToCheck = latitude !== undefined ? latitude : venue.latitude;
            const lonToCheck = longitude !== undefined ? longitude : venue.longitude;

            if (latToCheck !== undefined && lonToCheck !== undefined && !isValidCoordinate(latToCheck, lonToCheck)) {
                return res.status(400).json({ success: false, message: "INVALID_COORDINATES" });
            }
            if (latitude !== undefined) venue.latitude = parseFloat(latitude);
            if (longitude !== undefined) venue.longitude = parseFloat(longitude);
        }

        if (name) venue.name = name;
        if (category !== undefined) venue.category = category;
        if (address) venue.address = address;
        if (city) venue.city = city;
        if (capacity !== undefined) venue.capacity = parseInt(capacity);

        if (facilities !== undefined) {
            try {
                venue.facilities = typeof facilities === "string" ? JSON.parse(facilities) : facilities;
            } catch (e) {
                return res.status(400).json({ success: false, message: "Facilities phải là định dạng JSON hợp lệ." });
            }
        }

        if (req.file && req.file.path) {
            venue.imageUrl = req.file.path;
        } else if (imageUrl !== undefined) {
            venue.imageUrl = imageUrl;
        }

        if (seatingLayout !== undefined) {
            venue.seatingLayout = seatingLayout;
        }

        await venue.save();

        return res.status(200).json({ success: true, message: "Đã lưu sơ đồ sân khấu thành công" });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi server:", error: error.message });
    }
}

export const deleteVenue = async (req, res) => {
    try {
        const { id } = req.params;

        const venue = await Venue.findById(id);
        if (!venue) {
            return res.status(404).json({ success: false, message: "VENUE_NOT_FOUND" });
        }
        const eventInUse = await Event.findOne({ venueId: id });
        if (eventInUse) {
            return res.status(400).json({ success: false, message: "VENUE_IN_USE" });
        }

        await Venue.findByIdAndDelete(id);

        return res.status(200).json({ success: true, message: "Đã xóa địa điểm" });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi server:", error: error.message });
    }
}


// [GET] /api/admin/categories
export const getCategories = async (req, res) => {
    try {
        const categories = await Category.find().sort({ createdAt: -1 });
        return res.status(200).json({ success: true, data: categories });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi server:", error: error.message });
    }
}

// [POST] /api/admin/categories
export const createCategory = async (req, res) => {
    try {
        const { name } = req.body;
        if (!name) return res.status(400).json({ success: false, message: "Vui lòng nhập tên loại địa điểm." });

        const category = await Category.create({ name });
        return res.status(201).json({ success: true, data: category });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi server:", error: error.message });
    }
}

// [PUT] /api/admin/categories/:id
export const updateCategory = async (req, res) => {
    try {
        const { name } = req.body;
        const category = await Category.findByIdAndUpdate(req.params.id, { name }, { returnDocument: "after" });
        if (!category) {
            return res.status(404).json({ success: false, message: "Không tìm thấy danh mục." });
        }

        return res.status(200).json({ success: true, message: "Cập nhật thành công", data: category });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi server:", error: error.message });
    }
}

// [DELETE] /api/admin/categories/:id
export const deleteCategory = async (req, res) => {
    try {
        const { id } = req.params;
        const venueInUse = await Venue.findOne({ category: id });
        if (venueInUse) {
            return res
                .status(400)
                .json({ success: false, message: "Không thể xóa! Đang có địa điểm sử dụng danh mục này." });
        }

        const eventInUse = await Event.findOne({ categoryId: id });
        if (eventInUse) {
            return res
                .status(400)
                .json({ success: false, message: "Không thể xóa! Đang có sự kiện sử dụng danh mục này." });
        }

        await Category.findByIdAndDelete(id);
        return res.status(200).json({ success: true, message: "Xóa thành công" });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi server:", error: error.message });
    }
}

