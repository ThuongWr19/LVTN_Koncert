import bcrypt from "bcryptjs";
import { User } from "./user.model.js";
import { FollowArtist } from "../artists/artist.model.js";
import { FollowOrganization } from "../organizers/organizer.model.js";
import { transporter } from "../../utils/utils.js";

//[GET] /api/users/me
export const getMe = async (req, res) => {
	try {
		const user = await User.findById(req.user.userId);
		if (!user) {
			return res.status(404).json({
				success: false,
				message: "Người dùng không tồn tại trong hệ thống.",
			});
		}

		return res.status(200).json({
			success: true,
			data: {
				userId: user._id,
				email: user.email,
				full_name: user.full_name,
				phone: user.phone || "",
				avatarUrl: user.avatarUrl || "",
				role: user.role,
				status: user.status,
				createdAt: user.createdAt,
			},
		});
	} catch (error) {
		return res.status(500).json({
			success: false,
			message: "Lỗi server:",
			error: error.message,
		});
	}
};

//[PUT] /api/users/me
export const updateMe = async (req, res) => {
	try {
		const { fullName, phone } = req.body;
		const userId = req.user.userId;
		const updateData = {};
		if (phone) {
			const phoneRegex = /^(0|\+84)[3|5|7|8|9][0-9]{8}$/;
			if (!phoneRegex.test(phone)) {
				return res.status(400).json({
					success: false,
					message: "Số điện thoại không hợp lệ",
				});
			}
			updateData.phone = phone;
		}

		if (req.file) {
			const cloudinaryUrl = req.file.path;
			req.file.secure_url = req.file.url;
			if (cloudinaryUrl) {
				updateData.avatarUrl = cloudinaryUrl;
			}
		}

		if (fullName !== undefined) {
			updateData.full_name = fullName;
		}

		const updatedUser = await User.findByIdAndUpdate(userId, { $set: updateData }, { returnDocument: "after" });

		if (!updatedUser) {
			return res.status(404).json({
				success: false,
				message: "Người dùng không tồn tại.",
			});
		}

		return res.status(200).json({
			data: {
				user: {
					userId: updatedUser._id,
					email: updatedUser.email,
					full_name: updatedUser.full_name,
					phone: updatedUser.phone || "",
					avatarUrl: updatedUser.avatarUrl || "",
					role: updatedUser.role,
					status: updatedUser.status,
					createdAt: updatedUser.createdAt,
				},
			},
		});
	} catch (error) {
		return res.status(500).json({
			success: false,
			message: "Lỗi server:",
			error: error.message,
		});
	}
};

// [POST] /api/users/me/change-password
export const changePassword = async (req, res) => {
	try {
		const { oldPassword, newPassword, confirmNewPassword } = req.body;
		const userId = req.user.userId;

		if (!oldPassword || !newPassword || !confirmNewPassword) {
			return res.status(400).json({
				success: false,
				message: "Vui lòng nhập đầy đủ thông tin",
			});
		}

		if (newPassword !== confirmNewPassword) {
			return res.status(400).json({
				success: false,
				message: "Mật khẩu xác nhận không trùng khớp với mật khẩu mới.",
			});
		}

		const passwordRegex = /^(?=.*[A-Z])(?=.*[!@#$%^&*(),.?":{}|<>\-_]).{7,}$/;
		if (!passwordRegex.test(newPassword)) {
			return res.status(400).json({
				success: false,
				message: "Mật khẩu mới không đủ mạnh (Cần ít nhất 1 chữ hoa, 1 ký tự đặc biệt và tối thiểu 7 ký tự).",
			});
		}

		const user = await User.findById(userId);
		const isMatch = await bcrypt.compare(oldPassword, user.password);
		if (!isMatch) {
			return res.status(400).json({
				success: false,
				message: "Mật khẩu cũ không chính xác.",
			});
		}

		const salt = await bcrypt.genSalt(10);
		const hashedPassword = await bcrypt.hash(newPassword, salt);
		user.password = hashedPassword;
		await user.save();

		const mailOptions = {
			from: `"Koncert" <${process.env.EMAIL_USER}>`,
			to: user.email,
			subject: "Thông báo thay đổi mật khẩu - Koncert",
			html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; line-height: 1.5;">
          <h2>Xin chào ${user.full_name},</h2>
          <p>Mật khẩu tài khoản Koncert của bạn vừa được thay đổi thành công vào lúc ${new Date().toLocaleString("vi-VN")}.</p>
          <p style="color: red;">Nếu bạn <strong>KHÔNG</strong> thực hiện yêu cầu này, vui lòng liên hệ với bộ phận hỗ trợ của chúng tôi ngay lập tức để bảo vệ tài khoản.</p>
          <hr />
          <p style="color: #666; font-size: 12px;">Koncert - Đặt vé sự kiện trực tuyến</p>
        </div>
      `,
		};

		transporter.sendMail(mailOptions).catch((err) => {
			console.error("Lỗi khi gửi email thông báo đổi mật khẩu:", err);
		});

		return res.status(200).json({
			message: "Đổi mật khẩu thành công",
		});
	} catch (error) {
		return res.status(500).json({
			success: false,
			message: "Lỗi server:",
			error: error.message,
		});
	}
};


// [POST] /api/users/artists/:id/follow
export const toggleFollowArtist = async (req, res) => {
	try {
		const { id } = req.params;
		const userId = req.user.userId;

		const existingFollow = await FollowArtist.findOne({ userId, artistId: id });
		if (existingFollow) {
			await FollowArtist.deleteOne({ _id: existingFollow._id });
			return res.status(200).json({ success: true, message: "Đã bỏ theo dõi", isFollowing: false });
		} else {
			await FollowArtist.create({ userId, artistId: id });
			return res.status(200).json({ success: true, message: "Đã theo dõi", isFollowing: true });
		}
	} catch (error) {
		return res.status(500).json({ success: false, message: error.message });
	}
};

// [GET] /api/users/artists/:id/follow
export const checkFollowArtist = async (req, res) => {
	try {
		const { id } = req.params;
		const userId = req.user.userId;

		const existingFollow = await FollowArtist.findOne({ userId, artistId: id });
		return res.status(200).json({ success: true, isFollowing: !!existingFollow });
	} catch (error) {
		return res.status(500).json({ success: false, message: error.message });
	}
};

// [GET] /api/users/artists/following
export const getFollowedArtists = async (req, res) => {
	try {
		const userId = req.user.userId;
		const follows = await FollowArtist.find({ userId }).populate("artistId");
		const artists = follows.map(f => f.artistId).filter(a => a != null);

		return res.status(200).json({ success: true, data: artists });
	} catch (error) {
		return res.status(500).json({ success: false, message: error.message });
	}
};

// [POST] /api/users/organizers/:id/follow
export const toggleFollowOrganization = async (req, res) => {
	try {
		const { id } = req.params;
		const userId = req.user.userId;

		const existingFollow = await FollowOrganization.findOne({ userId, orgId: id });
		if (existingFollow) {
			await FollowOrganization.deleteOne({ _id: existingFollow._id });
			return res.status(200).json({ success: true, message: "Đã bỏ theo dõi", isFollowing: false });
		} else {
			await FollowOrganization.create({ userId, orgId: id });
			return res.status(200).json({ success: true, message: "Đã theo dõi", isFollowing: true });
		}
	} catch (error) {
		return res.status(500).json({ success: false, message: error.message });
	}
};

// [GET] /api/users/organizers/:id/follow
export const checkFollowOrganization = async (req, res) => {
	try {
		const { id } = req.params;
		const userId = req.user.userId;

		const existingFollow = await FollowOrganization.findOne({ userId, orgId: id });
		return res.status(200).json({ success: true, isFollowing: !!existingFollow });
	} catch (error) {
		return res.status(500).json({ success: false, message: error.message });
	}
};

// [GET] /api/users/organizers/following
export const getFollowedOrganizations = async (req, res) => {
	try {
		const userId = req.user.userId;
		const follows = await FollowOrganization.find({ userId }).populate("orgId");
		const organizers = follows.map(f => f.orgId).filter(o => o != null);

		return res.status(200).json({ success: true, data: organizers });
	} catch (error) {
		return res.status(500).json({ success: false, message: error.message });
	}
};

// [POST] /api/users/events/:eventId/reviews
export const addEventReview = async (req, res) => {
	try {
		const { eventId } = req.params;
		const userId = req.user.userId;
		const { rating, comment } = req.body;

		if (!rating || !comment) {
			return res.status(400).json({ success: false, message: "Vui lòng cung cấp số sao đánh giá và nội dung bình luận." });
		}

		// Optional: We could check if user has bought a ticket for this event
		// const { Order } = await import("../orders/order.model.js");
		// const hasBought = await Order.findOne({ userId, eventId, paymentStatus: "paid" });
		// if (!hasBought) return res.status(403).json({ success: false, message: "Bạn chỉ có thể đánh giá sự kiện khi đã từng mua vé." });
		
		const { Review, Event } = await import("../events/event.model.js");
		
		const event = await Event.findById(eventId);
		if (!event) {
			return res.status(404).json({ success: false, message: "Sự kiện không tồn tại." });
		}
		
		const now = new Date();
		if (new Date(event.endDate) > now && event.status !== "completed") {
			return res.status(400).json({ success: false, message: "Chỉ có thể đánh giá sau khi sự kiện đã kết thúc." });
		}

		const { Ticket } = await import("../tickets/ticket.model.js");
		const hasTicket = await Ticket.findOne({ eventId, userId, status: { $in: ["active", "checked_in"] } });
		if (!hasTicket) {
			return res.status(403).json({ success: false, message: "Bạn chỉ có thể đánh giá những sự kiện đã tham gia hoặc đã mua vé." });
		}

		const existingReview = await Review.findOne({ eventId, userId });
		if (existingReview) {
			existingReview.rating = rating;
			existingReview.comment = comment;
			await existingReview.save();
			return res.status(200).json({ success: true, message: "Đã cập nhật đánh giá thành công." });
		} else {
			await Review.create({ eventId, userId, rating, comment });
			return res.status(201).json({ success: true, message: "Đã gửi đánh giá thành công." });
		}
	} catch (error) {
		return res.status(500).json({ success: false, message: error.message });
	}
};

// [GET] /api/users/events/:eventId/reviews/me
export const getMyEventReview = async (req, res) => {
	try {
		const { eventId } = req.params;
		const userId = req.user.userId;
		
		const { Review, Event } = await import("../events/event.model.js");
		const existingReview = await Review.findOne({ eventId, userId });
		
		const event = await Event.findById(eventId);
		const now = new Date();
		const isCompleted = event && (new Date(event.endDate) <= now || event.status === "completed");
		
		const { Ticket } = await import("../tickets/ticket.model.js");
		const hasTicket = await Ticket.findOne({ eventId, userId, status: { $in: ["active", "checked_in"] } });
		
		let canReview = true;
		let reason = "";
		if (!isCompleted) {
			canReview = false;
			reason = "Chỉ có thể đánh giá sau khi sự kiện đã kết thúc.";
		} else if (!hasTicket) {
			canReview = false;
			reason = "Bạn cần mua vé (và chưa chuyển nhượng cho người khác) để có thể đánh giá sự kiện này.";
		}
		
		return res.status(200).json({ success: true, data: existingReview, canReview, reason });
	} catch (error) {
		return res.status(500).json({ success: false, message: error.message });
	}
};