import { Artist } from "./artist.model.js";
import { EventArtist } from "../events/event.model.js";

//[GET] /api/artists
export const getArtists = async (req, res) => {
	try {
		const { keyword, page = 1, limit = 20 } = req.query;
		const parsedPage = parseInt(page);
		const parsedLimit = parseInt(limit);
		const skip = (parsedPage - 1) * parsedLimit;

		let query = {};
		if (keyword) query.name = { $regex: keyword, $options: "i" };

		const artists = await Artist.find(query).sort({ name: 1 }).skip(skip).limit(parsedLimit).lean();

		const total = await Artist.countDocuments(query);

		return res.status(200).json({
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
		return res.status(500).json({
			success: false,
			message: "Lỗi server",
			error: error.message,
		});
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
			return res.status(400).json({
				success: false,
				message: "Tên nghệ sĩ không được để trống",
			});
		const existing = await Artist.findOne({
			name: { $regex: `^${name.trim()}$`, $options: "i" },
		});

		if (existing)
			return res.status(409).json({
				success: false,
				message: "Nghệ sĩ đã tồn tại trong hệ thống",
			});

		const artist = await Artist.create({
			name: name.trim(),
			description: description || "",
			imageUrl: imageUrl || "",
		});

		return res.status(201).json({
			success: true,
			message: "Thêm nghệ sĩ thành công",
			data: artist,
		});
	} catch (error) {
		return res.status(500).json({
			success: false,
			message: "Lỗi server",
			error: error.message,
		});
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
			return res.status(404).json({
				success: false,
				message: "Không tìm thấy nghệ sĩ",
			});
		}

		if (name && name.trim() !== artist.name) {
			const existing = await Artist.findOne({
				name: { $regex: `^${name.trim()}$`, $options: "i" },
				_id: { $ne: id },
			});
			if (existing) {
				return res.status(409).json({
					success: false,
					message: "Tên nghệ sĩ đã tồn tại",
				});
			}
			artist.name = name.trim();
		}

		if (description !== undefined) artist.description = description;
		if (imageUrl !== undefined) artist.imageUrl = imageUrl;

		await artist.save();

		return res.status(200).json({
			success: true,
			message: "Cập nhật nghệ sĩ thành công",
			data: artist,
		});
	} catch (error) {
		return res.status(500).json({
			success: false,
			message: "Lỗi server",
			error: error.message,
		});
	}
};

// [DELETE] /api/artists/:id
export const deleteArtist = async (req, res) => {
	try {
		const { id } = req.params;

		const artist = await Artist.findById(id);
		if (!artist) {
			return res.status(404).json({
				success: false,
				message: "Không tìm thấy nghệ sĩ",
			});
		}

		const usedInEvents = await EventArtist.findOne({ artistId: id });
		if (usedInEvents) {
			return res.status(400).json({
				success: false,
				message: "Không thể xóa nghệ sĩ này vì đã được gắn với một hoặc nhiều sự kiện",
			});
		}

		await Artist.findByIdAndDelete(id);

		return res.status(200).json({
			success: true,
			message: "Xóa nghệ sĩ thành công",
		});
	} catch (error) {
		return res.status(500).json({
			success: false,
			message: "Lỗi server",
			error: error.message,
		});
	}
};

// [GET] /api/artists/:id
export const getArtistById = async (req, res) => {
	try {
		const { id } = req.params;
		const artist = await Artist.findById(id).lean();
		if (!artist) {
			return res.status(404).json({
				success: false,
				message: "Không tìm thấy nghệ sĩ",
			});
		}
		return res.status(200).json({
			success: true,
			data: artist,
		});
	} catch (error) {
		return res.status(500).json({
			success: false,
			message: "Lỗi server",
			error: error.message,
		});
	}
};
