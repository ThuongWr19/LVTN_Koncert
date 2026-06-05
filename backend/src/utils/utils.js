import nodemailer from "nodemailer";
import dotenv from "dotenv";

dotenv.config();
export const transporter = nodemailer.createTransport({
	host: process.env.EMAIL_HOST,
	port: process.env.EMAIL_PORT,
	auth: {
		user: process.env.EMAIL_USER,
		pass: process.env.EMAIL_PASS,
	},
});

export const sendOTPEmail = async (to, otpCode, type) => {
	const subject = type === "verify_account" ? "Xác nhận tài khoản - Koncert" : "Đặt lại mật khẩu - Koncert";
	const html = `
              <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h2>Xin chào,</h2>
                <p>Mã OTP của bạn là:</p>
                <h1 style="color: #3B82F6; font-size: 32px;">${otpCode}</h1>
                <p>Mã có hiệu lực trong <strong>5 phút</strong>.</p>
                <p>Nếu bạn không yêu cầu, vui lòng bỏ qua email này.</p>
                <hr />
                <p style="color: #666; font-size: 12px;">Koncert - Đặt vé sự kiện trực tuyến</p>
              </div>
            `;
	await transporter.sendMail({
		from: `"Koncert" <${process.env.EMAIL_USER}>`,
		to,
		subject,
		html,
	});
};

export const sendInviteEmail = async (to, orgName, role) => {
	const roleName = role === "manager" ? "Quản lý (Manager)" : "Nhân viên (Staff)";
	const subject = `Lời mời tham gia ban tổ chức ${orgName} - Koncert`;
	const html = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 8px; padding: 20px;">
            <h2 style="color: #1F7A54; text-align: center;">KONCERT</h2>
            <h3>Xin chào,</h3>
            <p>Bạn vừa nhận được lời mời tham gia tổ chức <strong>${orgName}</strong> với vai trò <strong>${roleName}</strong> trên hệ thống Koncert.</p>
            <p>Vui lòng đăng nhập vào tài khoản của bạn trên nền tảng để chấp nhận lời mời này và bắt đầu công việc.</p>
            <br />
            <a href="${process.env.CLIENT_URL || "http://localhost:5173"}/signin" style="background-color: #1F7A54; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">Đăng nhập ngay</a>
            <hr style="margin-top: 30px; border: 0; border-top: 1px solid #eee;" />
            <p style="color: #666; font-size: 12px; text-align: center;">Koncert - Nền tảng kiến tạo sự kiện</p>
        </div>
    `;

	try {
		await transporter.sendMail({
			from: `"Koncert" <${process.env.EMAIL_USER}>`,
			to,
			subject,
			html,
		});
	} catch (error) {
		console.error("Lỗi gửi email mời thành viên:", error);
	}
};

export const sendTicketGiftInvitation = async (toEmail, senderName, eventName) => {
	const subject = `${senderName} vừa tặng bạn vé sự kiện ${eventName} - Koncert`;
	const html = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 8px; padding: 20px;">
            <h2 style="color: #1F7A54; text-align: center;">KONCERT</h2>
            <h3>Xin chào,</h3>
            <p>Bạn vừa nhận được một vé tham gia sự kiện <strong>${eventName}</strong> từ tài khoản <strong>${senderName}</strong>.</p>
            <p>Vui lòng đăng nhập vào hệ thống Koncert để kiểm tra và xác nhận nhận vé trong vòng 48 giờ. Sau thời gian này, nếu bạn không xác nhận, vé sẽ tự động được hoàn trả lại cho người tặng.</p>
            <br />
            <div style="text-align: center;">
                <a href="${process.env.CLIENT_URL || "http://localhost:5173"}/account" style="background-color: #1F7A54; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">Đăng nhập để Nhận vé</a>
            </div>
            <hr style="margin-top: 30px; border: 0; border-top: 1px solid #eee;" />
            <p style="color: #666; font-size: 12px; text-align: center;">Koncert - Nền tảng kiến tạo và phân phối vé sự kiện</p>
        </div>
    `;
	try {
		await transporter.sendMail({ from: `"Koncert" <${process.env.EMAIL_USER}>`, to: toEmail, subject, html });
	} catch (error) {
		console.error("Lỗi gửi email lời mời tặng vé:", error);
	}
};

export const sendTicketGiftConfirmation = async (senderEmail, senderName, recipientEmail, eventName) => {
	const subject = `Xác nhận gửi tặng vé sự kiện ${eventName} - Koncert`;
	const html = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 8px; padding: 20px;">
            <h2 style="color: #1F7A54; text-align: center;">KONCERT</h2>
            <h3>Xin chào ${senderName},</h3>
            <p>Bạn đã thao tác gửi tặng thành công vé sự kiện <strong>${eventName}</strong> cho tài khoản email <strong>${recipientEmail}</strong>.</p>
            <p>Hệ thống đã thông báo đến người nhận. Họ có 48 giờ để xác nhận món quà này.</p>
            <div style="background-color: #f8fafc; padding: 12px; border-radius: 6px; border-left: 4px solid #1F7A54; margin: 15px 0;">
                <p style="margin: 0; font-size: 14px;"><strong>Lưu ý:</strong> Trong trường hợp người nhận từ chối hoặc không xác nhận sau 48 giờ, vé sẽ được hệ thống tự động hoàn lại vào danh sách "Vé của tôi" của bạn.</p>
            </div>
            <p>Bạn có thể theo dõi tiến trình này trong mục <strong>Lịch sử giao dịch</strong>.</p>
            <hr style="margin-top: 30px; border: 0; border-top: 1px solid #eee;" />
            <p style="color: #666; font-size: 12px; text-align: center;">Koncert - Nền tảng kiến tạo và phân phối vé sự kiện</p>
        </div>
    `;
	try {
		await transporter.sendMail({ from: `"Koncert" <${process.env.EMAIL_USER}>`, to: senderEmail, subject, html });
	} catch (error) {
		console.error("Lỗi gửi email xác nhận tặng vé cho người gửi:", error);
	}
};
