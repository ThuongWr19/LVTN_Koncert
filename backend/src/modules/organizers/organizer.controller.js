import { Organization, OrganizerMember, OrganizerRequest, PendingOrgInvite } from "./organizer.model.js";
import { User } from "../users/user.model.js";
import { Ticket } from "../tickets/ticket.model.js";
import { Order } from "../orders/order.model.js";
import { sendInviteEmail, sendRemovalEmail } from "../../utils/utils.js";
import { Notification } from "../notifications/notification.model.js";
import { EventAssignment, Event } from "../events/event.model.js";

export const becomOrganizer = async (req, res) => {
	try {
		const { orgName, taxCode, email, phone, address, description } = req.body;

		if (!orgName) return res.status(400).json({ success: false, message: "Tên tổ chức không được bỏ trống." });
		if (!email) return res.status(400).json({ success: false, message: "Email liên hệ không được bỏ trống." });
		if (!phone) return res.status(400).json({ success: false, message: "Số điện thoại không được bỏ trống." });
		if (!address) return res.status(400).json({ success: false, message: "Địa chỉ không được bỏ trống." });

		const isAlreadyOwner = await OrganizerMember.findOne({ userId: req.userId, role: "owner" });
		if (isAlreadyOwner) return res.status(400).json({ success: false, message: "Bạn đã là chủ một tổ chức khác." });

		const hasPendingRequest = await OrganizerRequest.findOne({ userId: req.userId, status: "pending" });
		if (hasPendingRequest) return res.status(400).json({ success: false, message: "Bạn đã có một yêu cầu đăng ký đang chờ duyệt." });

		const verificationDocuments = req.files ? req.files.map((file) => file.path) : [];

		const request = await OrganizerRequest.create({
			userId: req.userId,
			orgName,
			taxCode,
			email,
			phone,
			address,
			description,
			verificationDocument: verificationDocuments || [],
			status: "pending",
		});

		return res.status(201).json({
			success: true,
			message: "Đã gửi yêu cầu đăng ký thành công. Vui lòng chờ Admin duyệt.",
			data: { requestId: request._id },
		});
	} catch (error) {
		return res.status(500).json({ success: false, message: "Lỗi hệ thống", error: error.message });
	}
};

export const getMyOrgInfo = async (req, res) => {
	try {
		const { orgId } = req.organizer;

		const organization = await Organization.findById(orgId);
		if (!organization) return res.status(400).json({ success: false, message: "Tổ chức không tồn tại." });

		return res.status(200).json({
			success: true,
			data: {
				orgId: organization._id,
				name: organization.name,
				taxCode: organization.taxCode,
				address: organization.address,
				email: organization.email,
				phone: organization.phone,
				description: organization.description,
				logoUrl: organization.logoUrl,
				status: organization.status,
				bankAccount: organization.bankAccountInfo,
				role: req.organizer.role,
			},
		});
	} catch (error) {
		return res.status(500).json({ success: false, message: "Lỗi lấy thông tin tổ chức", error: error.message });
	}
};

export const updateMyOrganization = async (req, res) => {
	try {
		const { orgId } = req.organizer;
		const { name, address, email, phone, description, taxCode } = req.body;
		const org = await Organization.findById(orgId);
		if (!org) return res.status(400).json({ success: false, message: "Tổ chức không tồn tại." });

		if (name !== undefined) org.name = name;
		if (address !== undefined) org.address = address;
		if (email !== undefined) org.email = email;
		if (phone !== undefined) org.phone = phone;
		if (description !== undefined) org.description = description;
		if (taxCode !== undefined) org.taxCode = taxCode;

		if (req.file) {
			const cloudinaryUrl = req.file.path || req.file.secure_url || req.file.url;
			if (cloudinaryUrl) org.logoUrl = cloudinaryUrl;
		}

		await org.save();
		return res.status(200).json({ success: true, message: "Cập nhật thông tin tổ chức thành công" });
	} catch (error) {
		return res.status(500).json({ success: false, message: "Lỗi hệ thống", error: error.message });
	}
};

export const configBankAccount = async (req, res) => {
	try {
		const { orgId } = req.organizer;
		const { accountNumber, bankName, accountHolder } = req.body;

		if (!accountNumber || !bankName || !accountHolder) return res.status(400).json({ success: false, message: "Vui lòng nhập đầy đủ thông tin ngân hàng." });

		await Organization.findByIdAndUpdate(orgId, {
			bankAccountInfo: { accountNumber, bankName, accountHolder, encrypted: false },
		});

		return res.status(200).json({ success: true, message: "Liên kết tài khoản ngân hàng thành công." });
	} catch (error) {
		return res.status(500).json({ success: false, message: "Lỗi hệ thống", error: error.message });
	}
};

export const getOrgMembers = async (req, res) => {
	try {
		const { orgId, role } = req.organizer;

		let query = { orgId };
		if (role === "manager") query.role = { $ne: "owner" };
		const members = await OrganizerMember.find(query)
			.populate("userId", "email full_name phone avatarUrl")
			.sort({ role: 1, joinedAt: -1 })
			.lean();
		return res.status(200).json({
			success: true,
			data: {
				members: members.map((m) => ({
					userId: m.userId?._id,
					email: m.userId?.email,
					fullName: m.userId?.full_name,
					avatarUrl: m.userId?.avatarUrl,
					role: m.role,
					status: m.status,
					invitedAt: m.invitedAt,
					joinedAt: m.joinedAt,
				})),
			},
		});
	} catch (error) {
		return res.status(500).json({ success: false, message: "Lỗi lấy danh sách thành viên", error: error.message });
	}
};

export const inviteStaff = async (req, res) => {
	try {
		const { orgId, role: currentRole } = req.organizer;
		const { email, role } = req.body;

		if (!["manager", "staff"].includes(role)) return res.status(400).json({ success: false, message: "Vai trò không hợp lệ." });

		if (currentRole === "manager" && role !== "staff") {
			return res.status(403).json({ success: false, message: "Quản lý chỉ có quyền mời Nhân viên (Staff)." });
		}

		const target = await User.findOne({ email: email.trim().toLowerCase() });
		const org = await Organization.findById(orgId);

		if (!target) {
			const existingPending = await PendingOrgInvite.findOne({ email: email.trim().toLowerCase(), orgId });
			if (existingPending) {
				return res.status(400).json({ success: false, message: "Đã gửi lời mời đến email này trước đó." });
			}

			await PendingOrgInvite.create({
				orgId,
				email: email.trim().toLowerCase(),
				role,
				invitedBy: req.userId,
				expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
			});
			await sendInviteEmail(email.trim().toLowerCase(), org.name, role);
			return res.status(200).json({ success: true, message: "Đã gửi lời mời qua email cho người dùng mới." });
		}

		const existing = await OrganizerMember.findOne({ orgId, userId: target._id });
		if (existing) {
			if (["revoked", "rejected"].includes(existing.status)) {
				existing.status = "pending";
				existing.role = role;
				existing.invitedAt = new Date();
				await existing.save();
			} else {
				return res.status(400).json({ success: false, message: "Nhân sự này đã tham gia hoặc đang chờ duyệt." });
			}
		} else {
			await OrganizerMember.create({
				orgId,
				userId: target._id,
				role,
				status: "pending",
				invitedAt: new Date(),
			});
		}

		await Notification.create({
			userId: target._id,
			title: "Lời mời tham gia tổ chức",
			content: `Bạn nhận được lời mời tham gia tổ chức "${org.name}" với vai trò ${role === "manager" ? "Quản lý" : "Nhân viên"}.`,
			type: "system",
			metadata: { orgId }
		});

		await sendInviteEmail(target.email, org.name, role);
		return res.status(200).json({ success: true, message: "Đã gửi lời mời thành công." });
	} catch (error) {
		return res.status(500).json({ success: false, message: "Lỗi mời nhân sự", error: error.message });
	}
};

export const revokeStaff = async (req, res) => {
	try {
		const { orgId, role: currentRole } = req.organizer;
		const { userId } = req.params;

		if (userId === req.userId.toString()) return res.status(400).json({ success: false, message: "Không thể tự xóa chính mình." });

		const member = await OrganizerMember.findOne({ orgId, userId }).populate("userId", "email full_name");
		if (!member) return res.status(404).json({ success: false, message: "Không tìm thấy nhân sự." });

		if (member.role === "owner") {
			return res.status(400).json({ success: false, message: "Không thể xóa quyền của Chủ tổ chức." });
		}

		if (currentRole === "manager" && member.role !== "staff") {
			return res.status(403).json({ success: false, message: "Quản lý chỉ có quyền xóa Nhân viên (Staff)." });
		}

		const orgEvents = await Event.find({
			orgId,
			status: { $nin: ["completed", "cancelled", "removed"] }
		}).select('_id name');

		if (orgEvents.length > 0) {
			const orgEventIds = orgEvents.map(e => e._id);
			const managingEvents = await EventAssignment.find({
				managerId: userId,
				eventId: { $in: orgEventIds }
			}).populate("eventId", "name");

			if (managingEvents.length > 0) {
				await EventAssignment.updateMany(
					{ managerId: userId, eventId: { $in: orgEventIds } },
					{ $set: { managerId: req.userId } }
				);
			}
		}

		member.status = "revoked";
		member.revokedAt = new Date();
		await member.save();

		await User.findByIdAndUpdate(userId, { role: "customer" });

		const org = await Organization.findById(orgId);
		if (member.userId && member.userId.email) {
			await sendRemovalEmail(member.userId.email, org.name);
		}

		return res.status(200).json({ success: true, message: "Đã thu hồi quyền thành viên thành công." });
	} catch (error) {
		return res.status(500).json({ success: false, message: "Lỗi loại bỏ nhân sự", error: error.message });
	}
};

export const changeStaffRole = async (req, res) => {
	try {
		const { orgId } = req.organizer;
		const { userId } = req.params;
		const { role } = req.body;
		if (!["manager", "staff"].includes(role)) return res.status(400).json({ success: false, message: "Cấp bậc không hợp lệ." });

		const member = await OrganizerMember.findOne({ orgId, userId });
		if (!member) return res.status(404).json({ success: false, message: "Nhân viên không tồn tại." });

		if (member.role === "owner") {
			return res.status(400).json({ success: false, message: "Không thể thay đổi cấp bậc của Chủ tổ chức." });
		}

		if (member.role === "manager" && role === "staff") {
			const orgEvents = await Event.find({ orgId, status: { $nin: ["completed", "cancelled", "removed"] } }).select('_id');
			if (orgEvents.length > 0) {
				const orgEventIds = orgEvents.map(e => e._id);
				await EventAssignment.updateMany(
					{ managerId: userId, eventId: { $in: orgEventIds } },
					{ $set: { managerId: req.userId } }
				);
			}
		}

		member.role = role;
		await member.save();

		return res.status(200).json({ success: true, message: "Thay đổi cấp bậc thành công." });
	} catch (error) {
		return res.status(500).json({ success: false, message: "Lỗi điều phối nhân sự", error: error.message });
	}
};

export const getAssignedEvents = async (req, res) => {
	try {
		const { orgId } = req.organizer;
		const { userId } = req.params;

		const member = await OrganizerMember.findOne({ orgId, userId, status: "active" });
		if (!member) return res.status(404).json({ success: false, message: "Nhân viên không tồn tại." });

		const assignments = await EventAssignment.find({ managerId: userId }).populate({
			path: "eventId",
			match: { orgId }
		});

		const eventIds = assignments.filter(a => a.eventId).map(a => a.eventId._id);
		return res.status(200).json({ success: true, data: eventIds });
	} catch (error) {
		return res.status(500).json({ success: false, message: "Lỗi lấy danh sách sự kiện phân công", error: error.message });
	}
};

export const assignEventsToStaff = async (req, res) => {
	try {
		const { orgId } = req.organizer;
		const { userId } = req.params;
		const { eventIds } = req.body;

		const member = await OrganizerMember.findOne({ orgId, userId, status: "active", role: { $in: ["manager", "owner"] } });
		if (!member) return res.status(400).json({ success: false, message: "Nhân sự không tồn tại hoặc không có quyền quản lý." });

		const orgEvents = await Event.find({ orgId, _id: { $in: eventIds }, status: { $nin: ["completed", "cancelled", "removed"] } }).select('_id');
		const validEventIds = orgEvents.map(e => e._id.toString());

		const currentAssignments = await EventAssignment.find({ managerId: userId }).populate('eventId');
		const currentOrgAssignments = currentAssignments.filter(a => a.eventId && a.eventId.orgId.toString() === orgId.toString());
		const currentEventIds = currentOrgAssignments.map(a => a.eventId._id.toString());

		const toRemove = currentEventIds.filter(id => !validEventIds.includes(id));
		const toAdd = validEventIds.filter(id => !currentEventIds.includes(id));

		if (toRemove.length > 0) {
			await EventAssignment.deleteMany({ managerId: userId, eventId: { $in: toRemove } });
		}

		if (toAdd.length > 0) {
			const newAssignments = toAdd.map(eventId => ({ managerId: userId, eventId }));
			await EventAssignment.insertMany(newAssignments);
		}

		return res.status(200).json({ success: true, message: "Cập nhật phân công sự kiện thành công." });
	} catch (error) {
		return res.status(500).json({ success: false, message: "Lỗi phân công sự kiện", error: error.message });
	}
};

export const leaveOrganization = async (req, res) => {
	try {
		const { orgId } = req.organizer;
		const userId = req.userId;

		const member = await OrganizerMember.findOne({ orgId, userId, status: "active" });
		if (!member) return res.status(404).json({ success: false, message: "Bạn không phải là thành viên của tổ chức này." });

		if (member.role === "owner") {
			return res.status(400).json({ success: false, message: "Chủ tổ chức không thể tự rời khỏi tổ chức. Vui lòng giải tán tổ chức hoặc chuyển nhượng quyền sở hữu." });
		}

		if (member.role === "manager") {
			const orgEvents = await Event.find({ orgId, status: { $nin: ["completed", "cancelled", "removed"] } }).select('_id');
			if (orgEvents.length > 0) {
				const orgEventIds = orgEvents.map(e => e._id);
				const ownerMember = await OrganizerMember.findOne({ orgId, role: "owner" });
				if (ownerMember) {
					await EventAssignment.updateMany(
						{ managerId: userId, eventId: { $in: orgEventIds } },
						{ $set: { managerId: ownerMember.userId } }
					);
				}
			}
		}

		member.status = "revoked";
		member.revokedAt = new Date();
		await member.save();

		await User.findByIdAndUpdate(userId, { role: "customer" });

		return res.status(200).json({ success: true, message: "Bạn đã rời khỏi tổ chức thành công." });
	} catch (error) {
		return res.status(500).json({ success: false, message: "Lỗi rời khỏi tổ chức", error: error.message });
	}
};

export const acceptInvite = async (req, res) => {
	try {
		const { orgId } = req.params;
		const userId = req.userId;

		const member = await OrganizerMember.findOne({ orgId, userId, status: "pending" });
		if (!member) return res.status(404).json({ success: false, message: "Không tìm thấy lời mời hoặc lời mời đã được xử lý." });

		const isAlreadyMember = await OrganizerMember.findOne({ userId, status: "active" });
		if (isAlreadyMember) return res.status(400).json({ success: false, message: "Bạn đã là thành viên của một tổ chức khác, không thể tham gia tổ chức mới." });

		member.status = "active";
		member.joinedAt = new Date();
		await member.save();
		const user = await User.findById(userId);
		if (user && user.role === "customer") {
			user.role = "organizer";
			await user.save();
		}

		await Notification.updateMany(
			{ userId, "metadata.orgId": orgId, title: "Lời mời tham gia tổ chức" },
			{ $set: { "metadata.status": "accepted" } }
		);

		return res.status(200).json({ success: true, message: "Bạn đã tham gia tổ chức thành công." });
	} catch (error) {
		return res.status(500).json({ success: false, message: "Lỗi chấp nhận lời mời", error: error.message });
	}
};

export const rejectInvite = async (req, res) => {
	try {
		const { orgId } = req.params;
		const { reason } = req.body;
		const userId = req.userId;

		const member = await OrganizerMember.findOne({ orgId, userId, status: "pending" }).populate("userId", "full_name email");
		if (!member) return res.status(404).json({ success: false, message: "Không tìm thấy lời mời hoặc lời mời đã được xử lý." });

		const org = await Organization.findById(orgId);
		const notifiableMembers = await OrganizerMember.find({ orgId, role: { $in: ["owner", "manager"] } });

		const notifications = notifiableMembers.map((m) => ({
			userId: m.userId,
			title: "Lời mời tham gia bị từ chối",
			content: `Người dùng ${member.userId?.full_name || member.userId?.email} đã từ chối lời mời tham gia tổ chức "${org.name}". Lý do: ${reason || "Không có lý do"}.`,
			type: "system",
			metadata: { orgId }
		}));

		if (notifications.length > 0) {
			await Notification.insertMany(notifications);
		}

		member.status = "rejected";
		member.rejectionReason = reason;
		member.rejectedAt = new Date();
		await member.save();

		await Notification.updateMany(
			{ userId, "metadata.orgId": orgId, title: "Lời mời tham gia tổ chức" },
			{ $set: { "metadata.status": "rejected" } }
		);

		return res.status(200).json({ success: true, message: "Đã từ chối lời mời tham gia tổ chức." });
	} catch (error) {
		return res.status(500).json({ success: false, message: "Lỗi từ chối lời mời", error: error.message });
	}
};

export const getOrganizerDashboardStats = async (req, res) => {
	try {
		const { orgId } = req.organizer;

		const events = await Event.find({ orgId }).select("_id name startTime status").sort({ startTime: 1 });
		const eventIds = events.map((e) => e._id);

		const orderStats = await Order.aggregate([
			{ $match: { eventId: { $in: eventIds }, status: "completed" } },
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

		const ticketStats = await Ticket.aggregate([
			{ $match: { eventId: { $in: eventIds }, status: { $in: ["sold", "checked-in", "pending"] } } },
			{
				$group: {
					_id: "$status",
					count: { $sum: 1 }
				}
			}
		]);

		let totalTicketsSold = 0;
		let checkedInTicketsCount = 0;
		const ticketStatusDistribution = {
			pending: 0,
			sold: 0,
			checkedIn: 0
		};

		ticketStats.forEach(stat => {
			if (stat._id === "sold") {
				totalTicketsSold += stat.count;
				ticketStatusDistribution.sold += stat.count;
			}
			if (stat._id === "checked-in") {
				totalTicketsSold += stat.count;
				checkedInTicketsCount += stat.count;
				ticketStatusDistribution.checkedIn += stat.count;
			}
			if (stat._id === "pending") {
				ticketStatusDistribution.pending += stat.count;
			}
		});

		const recentOrders = await Order.find({ eventId: { $in: eventIds }, status: "completed" })
			.populate("eventId", "name")
			.populate("userId", "full_name email")
			.sort({ createdAt: -1 })
			.limit(5)
			.lean();

		const recentOrdersMapped = recentOrders.map(o => ({
			...o,
			grossAmount: o.isSystemVoucher ? o.totalAmount : o.finalAmount
		}));

		const thirtyDaysAgo = new Date();
		thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

		const revenueByDayRaw = await Order.aggregate([
			{
				$match: {
					eventId: { $in: eventIds },
					status: "completed",
					createdAt: { $gte: thirtyDaysAgo }
				}
			},
			{
				$group: {
					_id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: "Asia/Ho_Chi_Minh" } },
					gross: {
						$sum: {
							$cond: [
								{ $eq: ["$isSystemVoucher", true] },
								"$totalAmount",
								"$finalAmount"
							]
						}
					},
					net: {
						$sum: {
							$subtract: [
								{
									$cond: [
										{ $eq: ["$isSystemVoucher", true] },
										"$totalAmount",
										"$finalAmount"
									]
								},
								"$platformFee"
							]
						}
					}
				}
			},
			{ $sort: { _id: 1 } }
		]);

		const revenueByDay = [];
		for (let i = 29; i >= 0; i--) {
			const d = new Date();
			d.setDate(d.getDate() - i);
			const dateStr = d.toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });
			const stat = revenueByDayRaw.find(r => r._id === dateStr);
			revenueByDay.push({
				date: dateStr,
				gross: stat ? stat.gross : 0,
				net: stat ? stat.net : 0
			});
		}

		const topEventsRaw = await Ticket.aggregate([
			{ $match: { eventId: { $in: eventIds }, status: { $in: ["sold", "checked-in"] } } },
			{
				$group: {
					_id: "$eventId",
					ticketsSold: { $sum: 1 }
				}
			},
			{ $sort: { ticketsSold: -1 } },
			{ $limit: 3 }
		]);

		const topEvents = topEventsRaw.map(t => {
			const eventObj = events.find(e => e._id.toString() === t._id.toString());
			return {
				eventId: t._id,
				name: eventObj ? eventObj.name : "Unknown",
				ticketsSold: t.ticketsSold
			};
		});

		const now = new Date();
		const upcomingEvents = events.filter(e => ["published", "ongoing"].includes(e.status) && new Date(e.startTime) > now).slice(0, 5);
		const activeEventsCount = events.filter(e => ["published", "ongoing"].includes(e.status)).length;

		return res.status(200).json({
			success: true,
			data: {
				metrics: {
					grossRevenue,
					netRevenue,
					totalTicketsSold,
					checkedInTicketsCount,
					activeEventsCount
				},
				ticketStatusDistribution,
				recentOrders: recentOrdersMapped,
				revenueByDay,
				upcomingEvents,
				topEvents
			}
		});

	} catch (error) {
		return res.status(500).json({ success: false, message: "Lỗi lấy thống kê dashboard", error: error.message });
	}
};
