import { Artist } from "./artist.model.js";
import { EventArtist } from "../events/event.model.js";
import { User } from "../users/user.model.js";
import { Notification } from "../notifications/notification.model.js";
import { OrganizerMember } from "../organizers/organizer.model.js";
import { sendArtistApprovalEmail } from "../../utils/utils.js";

//[GET] /api/artists
export const getArtists = async (req, res) => {
    try {
        const { keyword, page = 1, limit = 20 } = req.query;
        const parsedPage = parseInt(page);
        const parsedLimit = parseInt(limit);
        const skip = (parsedPage - 1) * parsedLimit;

        let query = { $or: [{ status: "approved" }, { status: { $exists: false } }] };
        if (keyword) query.name = { $regex: keyword, $options: "i" };

        const artists = await Artist.find(query).sort({ name: 1 }).skip(skip).limit(parsedLimit).lean();

        const total = await Artist.countDocuments(query);

        return res
            .status(200)
            .json({
                success: true,
                data: {
                    artists,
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

//[POST] /api/artists
export const createArtists = async (req, res) => {
    try {
        const { name, description } = req.body;
        let { imageUrl } = req.body;

        if (req.file) {
            imageUrl = req.file.path;
        }

        if (!name || name.trim() === "")
            return res.status(400).json({ success: false, message: "Tên nghệ sĩ không được để trống" });
        const existing = await Artist.findOne({ name: { $regex: `^${name.trim()}$`, $options: "i" } });

        if (existing) return res.status(409).json({ success: false, message: "Nghệ sĩ đã tồn tại trong hệ thống" });

        const isAdmin = req.user && req.user.role === "admin";
        const orgId = req.organizer ? req.organizer.orgId : null;

        const artist = await Artist.create({
            name: name.trim(),
            description: description || "",
            imageUrl: imageUrl || "",
            status: isAdmin ? "approved" : "pending",
            requestedBy: orgId,
        });

        if (!isAdmin) {
            try {
                const admins = await User.find({ role: "admin" });
                const adminNotifications = admins.map((admin) => ({
                    userId: admin._id,
                    title: "Yêu cầu duyệt nghệ sĩ mới",
                    content: `Có yêu cầu tạo nghệ sĩ "${artist.name}" đang chờ duyệt.`,
                    type: "system",
                    metadata: { artistId: artist._id, type: "artist_approval" },
                }));
                if (adminNotifications.length > 0) {
                    await Notification.insertMany(adminNotifications);
                }
            } catch (err) {
                console.error("Lỗi tạo thông báo:", err);
            }

            return res
                .status(201)
                .json({
                    success: true,
                    message: "Yêu cầu thêm nghệ sĩ đã được gửi. Vui lòng chờ Admin duyệt.",
                    data: artist,
                });
        }

        return res.status(201).json({ success: true, message: "Thêm nghệ sĩ thành công", data: artist });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi server", error: error.message });
    }
};

// [PUT] /api/artists/:id
export const updateArtist = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, description } = req.body;
        let { imageUrl } = req.body;

        if (req.file) {
            imageUrl = req.file.path;
        }

        const artist = await Artist.findById(id);
        if (!artist) {
            return res.status(404).json({ success: false, message: "Không tìm thấy nghệ sĩ" });
        }

        if (name && name.trim() !== artist.name) {
            const existing = await Artist.findOne({
                name: { $regex: `^${name.trim()}$`, $options: "i" },
                _id: { $ne: id },
            });
            if (existing) {
                return res.status(409).json({ success: false, message: "Tên nghệ sĩ đã tồn tại" });
            }
            artist.name = name.trim();
        }

        if (description !== undefined) artist.description = description;
        if (imageUrl !== undefined) artist.imageUrl = imageUrl;

        await artist.save();

        return res.status(200).json({ success: true, message: "Cập nhật nghệ sĩ thành công", data: artist });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi server", error: error.message });
    }
};

// [DELETE] /api/artists/:id
export const deleteArtist = async (req, res) => {
    try {
        const { id } = req.params;

        const artist = await Artist.findById(id);
        if (!artist) {
            return res.status(404).json({ success: false, message: "Không tìm thấy nghệ sĩ" });
        }

        const usedInEvents = await EventArtist.findOne({ artistId: id });
        if (usedInEvents) {
            return res
                .status(400)
                .json({
                    success: false,
                    message: "Không thể xóa nghệ sĩ này vì đã được gắn với một hoặc nhiều sự kiện",
                });
        }

        await Artist.findByIdAndDelete(id);

        return res.status(200).json({ success: true, message: "Xóa nghệ sĩ thành công" });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi server", error: error.message });
    }
};

// [GET] /api/artists/:id
export const getArtistById = async (req, res) => {
    try {
        const { id } = req.params;
        const artist = await Artist.findById(id).lean();
        if (!artist) {
            return res.status(404).json({ success: false, message: "Không tìm thấy nghệ sĩ" });
        }
        return res.status(200).json({ success: true, data: artist });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi server", error: error.message });
    }
};

// [GET] /api/artists/requests (Admin only)
export const getArtistRequests = async (req, res) => {
    try {
        const { status = "pending", page = 1, limit = 20 } = req.query;
        const parsedPage = parseInt(page);
        const parsedLimit = parseInt(limit);
        const skip = (parsedPage - 1) * parsedLimit;

        const query = { status };
        const requests = await Artist.find(query)
            .populate("requestedBy", "name")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(parsedLimit)
            .lean();
        const total = await Artist.countDocuments(query);

        return res
            .status(200)
            .json({
                success: true,
                data: {
                    requests,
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

// [PUT] /api/artists/:id/approve (Admin only)
export const approveArtist = async (req, res) => {
    try {
        const artist = await Artist.findByIdAndUpdate(req.params.id, { status: "approved" }, { new: true });
        if (!artist) return res.status(404).json({ success: false, message: "Không tìm thấy" });

        if (artist.requestedBy) {
            try {
                const members = await OrganizerMember.find({ orgId: artist.requestedBy, status: "active" }).populate(
                    "userId",
                    "email",
                );
                const notifications = members.map((m) => ({
                    userId: m.userId._id,
                    title: "Nghệ sĩ đã được duyệt",
                    content: `Yêu cầu tạo nghệ sĩ "${artist.name}" của bạn đã được Admin phê duyệt.`,
                    type: "organizer",
                    metadata: { artistId: artist._id },
                }));
                if (notifications.length > 0) {
                    await Notification.insertMany(notifications);
                }

                for (const m of members) {
                    if (m.userId && m.userId.email && (m.role === "owner" || m.role === "manager")) {
                        sendArtistApprovalEmail(m.userId.email, artist.name, true);
                    }
                }
            } catch (err) {
                console.error("Lỗi tạo thông báo duyệt nghệ sĩ:", err);
            }
        }

        return res.status(200).json({ success: true, message: "Đã duyệt nghệ sĩ", data: artist });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi server", error: error.message });
    }
};

// [PUT] /api/artists/:id/reject (Admin only)
export const rejectArtist = async (req, res) => {
    try {
        const { reason } = req.body;
        const artist = await Artist.findByIdAndUpdate(
            req.params.id,
            { status: "rejected", rejectionReason: reason },
            { new: true },
        );
        if (!artist) return res.status(404).json({ success: false, message: "Không tìm thấy" });

        if (artist.requestedBy) {
            try {
                const members = await OrganizerMember.find({ orgId: artist.requestedBy, status: "active" }).populate(
                    "userId",
                    "email",
                );
                const notifications = members.map((m) => ({
                    userId: m.userId._id,
                    title: "Yêu cầu tạo nghệ sĩ bị từ chối",
                    content: `Yêu cầu tạo nghệ sĩ "${artist.name}" đã bị từ chối. Lý do: ${reason || "Không có lý do"}.`,
                    type: "organizer",
                    metadata: { artistId: artist._id },
                }));
                if (notifications.length > 0) {
                    await Notification.insertMany(notifications);
                }

                for (const m of members) {
                    if (m.userId && m.userId.email && (m.role === "owner" || m.role === "manager")) {
                        sendArtistApprovalEmail(m.userId.email, artist.name, false, reason);
                    }
                }
            } catch (err) {
                console.error("Lỗi tạo thông báo từ chối nghệ sĩ:", err);
            }
        }

        return res.status(200).json({ success: true, message: "Đã từ chối nghệ sĩ", data: artist });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi server", error: error.message });
    }
};
