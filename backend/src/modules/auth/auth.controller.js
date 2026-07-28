import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import { User, OTP } from "../users/user.model.js";
import { sendOTPEmail } from "../../utils/utils.js";
import { PendingOrgInvite, OrganizerMember, Organization } from "../organizers/organizer.model.js";
import { Notification } from "../notifications/notification.model.js";

// [POST] /api/auth/signup
export const signup = async (req, res) => {
    try {
        const { email, password, full_name, phone } = req.body;

        let userExisting = await User.findOne({ email });
        if (userExisting) {
            if (userExisting.status === "active" && !userExisting.isGuestAccount) {
                return res.status(400).json({ success: false, message: "Email này đã được sử dụng." });
            }
        }

        const passwordRegex = /^(?=.*[A-Z])(?=.*[!@#$%^&*(),.?":{}|<>\-_]).{7,}$/;
        if (!passwordRegex.test(password)) {
            return res
                .status(400)
                .json({
                    success: false,
                    message: "Mật khẩu không đủ mạnh (Cần ít nhất 1 chữ hoa, 1 ký tự đặc biệt và tối thiểu 7 ký tự).",
                });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        let user;
        if (userExisting) {
            userExisting.password = hashedPassword;
            userExisting.full_name = full_name;
            userExisting.phone = phone;
            userExisting.status = "verification_pending";
            await userExisting.save();
            user = userExisting;
        } else {
            user = await User.create({ email, password: hashedPassword, full_name, phone });
        }

        const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
        const expiresAt = new Date(Date.now() + 5 * 60000);

        await OTP.create({ userId: user._id, otpCode: otpCode, type: "verify_account", expires_at: expiresAt });
        await sendOTPEmail(email, otpCode, "verify_account");
        return res.status(200).json({ success: true, message: "Vui lòng kiểm tra email để lấy mã OTP." });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi server:", error: error.message });
    }
};

// [POST] /api/auth/verifyOTP
export const verifyOTP = async (req, res) => {
    try {
        const { email, otpCode } = req.body;
        if (!email || !otpCode) {
            return res.status(400).json({ success: false, message: "Thiếu email hoặc otpCode." });
        }
        const user = await User.findOne({ email });
        if (!user) {
            return res.status(404).json({ success: false, message: "Email không tồn tại trong hệ thống." });
        }
        if (user.status === "active") {
            return res.status(400).json({ success: false, message: "Tài khoản này đã được xác thực." });
        }
        const otpRecord = await OTP.findOne({ userId: user._id, otpCode: otpCode, type: "verify_account" });
        if (!otpRecord || new Date() > otpRecord.expires_at) {
            return res.status(400).json({ success: false, message: "OTP sai hoặc đã hết hạn" });
        }
        user.status = "active";
        if (user.isGuestAccount) {
            user.isGuestAccount = false;
        }
        await user.save();
        await OTP.deleteMany({ userId: user._id });
        const pendingInvites = await PendingOrgInvite.find({ email, expiresAt: { $gt: new Date() } });
        if (pendingInvites.length > 0) {
            for (const invite of pendingInvites) {
                const existingMember = await OrganizerMember.findOne({ orgId: invite.orgId, userId: user._id });
                if (!existingMember) {
                    await OrganizerMember.create({
                        orgId: invite.orgId,
                        userId: user._id,
                        role: invite.role,
                        status: "pending",
                        invitedAt: new Date(),
                    });

                    const org = await Organization.findById(invite.orgId);
                    await Notification.create({
                        userId: user._id,
                        title: "Lời mời tham gia tổ chức",
                        content: `Bạn nhận được lời mời tham gia tổ chức "${org?.name || "Không rõ"}" với vai trò ${invite.role === "manager" ? "Quản lý" : "Nhân viên"}.`,
                        type: "system",
                        metadata: { orgId: invite.orgId },
                    });
                }
            }
            await PendingOrgInvite.deleteMany({ email });
        }

        return res.status(200).json({ success: true, message: "Xác nhận thành công" });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi server:", error: error.message });
    }
};

// [POST] /api/auth/resendOTP
export const resendOTP = async (req, res) => {
    try {
        const { email } = req.body;
        if (!email) return res.status(400).json({ success: false, message: "Thiếu email!" });

        const user = await User.findOne({ email });
        if (!user) return res.status(404).json({ success: false, message: "Email không tồn tại." });

        await OTP.deleteMany({ userId: user._id, type: "verify_account" });

        const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
        const expiresAt = new Date(Date.now() + 5 * 60000);

        await OTP.create({ userId: user._id, otpCode, type: "verify_account", expires_at });

        sendOTPEmail(email, otpCode, "verify_account").catch((err) => console.error(err));
        return res.json({ success: true, message: "Đã gửi lại OTP" });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi server:", error: error.message });
    }
};

const generateAccessToken = (user) => {
    return jwt.sign({ userId: user._id, email: user.email, role: user.role }, process.env.JWT_SECRET, {
        expiresIn: "30m",
    });
};

const generateRefreshToken = (user) => {
    return jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: "7d" });
};

// [POST] /api/auth/signin
export const signin = async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) return res.status(400).json({ success: false, message: "Thiếu email hoặc mật khẩu" });
        const user = await User.findOne({ email });
        if (!user) return res.status(401).json({ success: false, message: "Email không tồn tại." });

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.status(401).json({ success: false, message: "Email hoặc mật khẩu không đúng." });

        if (user.status === "locked") return res.status(403).json({ success: false, message: "Tài khoản đã bị khoá." });
        if (user.status === "verification_pending")
            return res
                .status(403)
                .json({ success: false, message: "Tài khoản chưa được xác thực. Vui lòng kiểm tra email." });

        const accessToken = generateAccessToken(user);
        const refreshToken = generateRefreshToken(user);

        res.cookie("refreshToken", refreshToken, {
            httpOnly: true,
            secure: true,
            sameSite: "strict",
            maxAge: 7 * 24 * 60 * 60 * 1000, //7 Ngày
        });

        return res.json({
            success: true,
            data: {
                accessToken,
                user: {
                    userId: user._id,
                    email: user.email,
                    full_name: user.full_name,
                    role: user.role,
                    status: user.status,
                    avatarUrl: user.avatarUrl,
                },
            },
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi server:", error: error.message });
    }
};

export const refreshToken = async (req, res) => {
    try {
        const refreshToken = req.cookies?.refreshToken;
        if (!refreshToken) return res.status(401).json({ success: false, message: "Vui lòng đăng nhập để tiếp tục." });

        const decoded = jwt.verify(refreshToken, process.env.JWT_SECRET);
        const user = await User.findById(decoded.userId);
        if (!user || user.status !== "active")
            return res.status(403).json({ success: false, message: "Refresh token không hợp lệ." });

        const newAccessToken = generateAccessToken(user);
        return res.status(200).json({ success: true, data: { accessToken: newAccessToken } });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi server:", error: error.message });
    }
};

export const logout = async (req, res) => {
    try {
        res.clearCookie("refreshToken");
        return res.status(200).json({ success: true, message: "Đăng xuất thành công" });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi server:", error: error.message });
    }
};

//[POST] /api/auth/forgot-password
export const forgotPassword = async (req, res) => {
    try {
        const { email } = req.body;
        if (!email) {
            return res.status(400).json({ success: false, message: "Thiếu email." });
        }

        const user = await User.findOne({ email });
        if (!user) {
            return res.status(404).json({ success: false, message: "Email này không tồn tại trong hệ thống." });
        }

        const oneHourAgo = new Date(Date.now() - 60 * 60000);
        const otpRequestCount = await OTP.countDocuments({
            userId: user._id,
            type: "reset_password",
            createdAt: { $gte: oneHourAgo },
        });

        if (otpRequestCount >= 2) {
            return res.status(429).json({ success: false, message: "Giới hạn yêu cầu. Vui lòng thử lại sau 1 tiếng" });
        }

        const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
        const expiresAt = new Date(Date.now() + 5 * 60000);
        await OTP.create({ userId: user._id, otpCode: otpCode, type: "reset_password", expires_at: expiresAt });
        await sendOTPEmail(email, otpCode, "reset_password");

        return res.status(200).json({ success: true, message: "Mã OTP đã được gửi đến email của bạn" });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi server:", error: error.message });
    }
};

export const resetPassword = async (req, res) => {
    try {
        const { email, otpCode, newPassword } = req.body;
        if (!email || !otpCode || !newPassword) {
            return res.status(400).json({ success: false, message: "Vui lòng nhập đầy đủ thông tin" });
        }
        const passwordRegex = /^(?=.*[A-Z])(?=.*[!@#$%^&*(),.?":{}|<>\-_]).{7,}$/;
        if (!passwordRegex.test(newPassword)) {
            return res
                .status(400)
                .json({
                    success: false,
                    message: "Mật khẩu mới không đủ mạnh(Bao gồm ít nhât 1 chữ viêt hoa và 1 ký tự đặt biệt)",
                });
        }

        const user = await User.findOne({ email });
        if (!user) {
            return res.status(404).json({ success: false, message: "Email này không tồn tại trong hệ thống." });
        }

        const otpRecord = await OTP.findOne({ userId: user._id, otpCode: otpCode, type: "reset_password" });

        if (!otpRecord || new Date() > otpRecord.expires_at) {
            return res.status(400).json({ success: false, message: "OTP sai hoặc đã hết hạn" });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(newPassword, salt);
        user.password = hashedPassword;
        await user.save();
        await OTP.deleteMany({ userId: user._id });
        return res.status(200).json({ success: true, message: "Đặt lại mật khẩu thành công" });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi server:", error: error.message });
    }
};
