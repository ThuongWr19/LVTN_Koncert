import { Organization, OrganizerMember, OrganizerRequest } from "./organizer.model.js";
import { User } from "../users/user.model.js";
import { Ticket } from "../tickets/ticket.model.js";
import { sendInviteEmail } from "../../utils/utils.js";
import { AuditLog } from "../admin/admin.model.js";

//[POST] /organizer/become
export const becomOrganizer = async (req, res) => {
	try {
		const { orgName, taxCode } = req.body;

		if (!orgName) return res.status(400).json({ success: false, message: "Tên tổ chức không được bỏ trống." });

		const isAlreadyOwner = await OrganizerMember.findOne({ userId: req.userId, role: "owner" });
		if (isAlreadyOwner) return res.status(400).json({ success: false, message: "Bạn đã là chủ một tổ chức khác." });

		const hasPendingRequest = await OrganizerRequest.findOne({ userId: req.userId, status: "pending" });
		if (hasPendingRequest) return res.status(400).json({ success: false, message: "Bạn đã có một yêu cầu đăng ký đang chờ duyệt." });

		const verificationDocuments = req.files ? req.files.map((file) => file.path) : [];

		const request = await OrganizerRequest.create({
			userId: req.userId,
			orgName,
			taxCode,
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

//[GET] /organizer/my-org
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
				logoUrl: organization.logoUrl,
				status: organization.status,
				bankAccount: organization.bankAccountInfo,
			},
		});
	} catch (error) {
		return res.status(500).json({ success: false, message: "Lỗi lấy thông tin tổ chức", error: error.message });
	}
};

//[PUT] /organizer/my-org
export const updateMyOrganization = async (req, res) => {
	try {
		const { orgId } = req.organizer;
		const { name, address } = req.body;
		const org = await Organization.findById(orgId);
		if (!org) return res.status(400).json({ success: false, message: "Tổ chức không tồn tại." });

		if (name) org.name = name;
		if (address) org.address = address;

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

//[PUT] /organizer/my-org/bank-account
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

//[GET] /organizer/my-org/members
export const getOrgMembers = async (req, res) => {
	try {
		const { orgId, role } = req.organizer;

		let query = { orgId };
		if (role === "manager") query.role = { $ne: "owner" };
		const members = await OrganizerMember.find(query).populate("userId", "email full_name phone avatarUrl").sort({ role: 1, joinedAt: -1 });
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

//[POST] /organizer/my-org/members/invite
export const inviteStaff = async (req, res) => {
	try {
		const { orgId } = req.organizer;
		const { email, role } = req.body;

		if (!["manager", "staff"].includes(role)) return res.status(400).json({ success: false, message: "Vai trò không hợp lệ." });

		const target = await User.findOne({ email: email.trim().toLowerCase() });
		if (!target) return res.status(404).json({ success: false, message: "Hệ thống chưa tìm thấy tài khoản người dùng này." });

		const existing = await OrganizerMember.findOne({ orgId, userId: target._id });
		if (existing) return res.status(400).json({ success: false, message: "Nhân sự này đã tham gia hoặc đang chờ duyệt." });

		const org = await Organization.findById(orgId);
		await OrganizerMember.create({
			orgId,
			userId: target._id,
			role,
			status: "pending",
			invitedAt: new Date(),
		});

		await sendInviteEmail(target.email, org.name, role);
		return res.status(200).json({ success: true, message: "Đã gửi lời mời thành công." });
	} catch (error) {
		return res.status(500).json({ success: false, message: "Lỗi mời nhân sự", error: error.message });
	}
};

//[DELETE] /organizer/my-org/members/:userId/revoke
export const revokeStaff = async (req, res) => {
	try {
		const { orgId } = req.organizer;
		const { userId } = req.params;

		if (userId === req.userId.toString()) return res.status(400).json({ success: false, message: "Không thể tự xóa chính mình." });

		const member = await OrganizerMember.findOne({ orgId, userId });
		if (!member) return res.status(404).json({ success: false, message: "Không tìm thấy nhân sự." });
		
		if (member.role === "owner") {
			return res.status(400).json({ success: false, message: "Không thể xóa quyền của Chủ tổ chức." });
		}

		await OrganizerMember.deleteOne({ _id: member._id });

		return res.status(200).json({ success: true, message: "Đã thu hồi quyền thành viên thành công." });
	} catch (error) {
		return res.status(500).json({ success: false, message: "Lỗi loại bỏ nhân sự", error: error.message });
	}
};

//[PUT] /organizer/my-org/members/:userId/role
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

		member.role = role;
		await member.save();

		return res.status(200).json({ success: true, message: "Thay đổi cấp bậc thành công." });
	} catch (error) {
		return res.status(500).json({ success: false, message: "Lỗi điều phối nhân sự", error: error.message });
	}
};
