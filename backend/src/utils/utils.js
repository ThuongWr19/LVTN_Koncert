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

export const sendArtistApprovalEmail = async (to, artistName, isApproved, reason) => {
	const statusText = isApproved ? "được ĐỒNG Ý" : "bị TỪ CHỐI";
	const subject = `Kết quả duyệt nghệ sĩ ${artistName} - Koncert`;
	const html = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 8px; padding: 20px;">
            <h2 style="color: #1F7A54; text-align: center;">KONCERT</h2>
            <h3>Xin chào,</h3>
            <p>Yêu cầu tạo nghệ sĩ <strong>${artistName}</strong> của bạn vừa <strong>${statusText}</strong> bởi Ban quản trị.</p>
            ${!isApproved ? `<p><strong>Lý do từ chối:</strong> ${reason || "Không có lý do cụ thể"}</p>` : `<p>Bạn đã có thể sử dụng nghệ sĩ này để tạo sự kiện mới.</p>`}
            <br />
            <a href="${process.env.CLIENT_URL || "http://localhost:5173"}/account?tab=notifications" style="background-color: #1F7A54; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">Xem chi tiết</a>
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
		console.error("Lỗi gửi email duyệt nghệ sĩ:", error);
	}
};

export const sendRemovalEmail = async (to, orgName) => {
	const subject = `Thông báo hủy quyền thành viên - ${orgName}`;
	const html = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 8px; padding: 20px;">
            <h2 style="color: #EF4444; text-align: center;">KONCERT</h2>
            <h3>Xin chào,</h3>
            <p>Chúng tôi xin thông báo rằng quyền thành viên của bạn tại tổ chức <strong>${orgName}</strong> đã bị gỡ bỏ bởi Chủ tổ chức.</p>
            <p>Kể từ thời điểm này, bạn sẽ không còn quyền truy cập vào bảng điều khiển Ban tổ chức và các sự kiện trực thuộc tổ chức này.</p>
            <br />
            <p>Nếu bạn có bất kỳ thắc mắc nào, vui lòng liên hệ trực tiếp với Chủ tổ chức của bạn.</p>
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
		console.error("Lỗi gửi email hủy quyền thành viên:", error);
	}
};

export const sendTicketGiftResultEmail = async (senderEmail, receiverEmail, senderName, receiverName, eventName, status) => {
	const isAccepted = status === "accepted";
	const isExpired = status === "expired";

	let subjectSender, htmlSender;
	let subjectReceiver, htmlReceiver;

	if (isAccepted) {
		subjectSender = `${receiverName} đã CHẤP NHẬN vé sự kiện ${eventName} - Koncert`;
		htmlSender = `
			<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 8px; padding: 20px;">
				<h2 style="color: #1F7A54; text-align: center;">KONCERT</h2>
				<h3>Xin chào ${senderName},</h3>
				<p>Tuyệt vời! <strong>${receiverName}</strong> đã chấp nhận lời mời nhận vé sự kiện <strong>${eventName}</strong> từ bạn.</p>
				<p>Vé đã được chuyển thành công sang tài khoản của người nhận. Cảm ơn bạn đã sử dụng tính năng tặng vé của Koncert!</p>
				<hr style="margin-top: 30px; border: 0; border-top: 1px solid #eee;" />
				<p style="color: #666; font-size: 12px; text-align: center;">Koncert - Nền tảng kiến tạo sự kiện</p>
			</div>
		`;

		subjectReceiver = `Nhận vé sự kiện ${eventName} THÀNH CÔNG - Koncert`;
		htmlReceiver = `
			<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 8px; padding: 20px;">
				<h2 style="color: #1F7A54; text-align: center;">KONCERT</h2>
				<h3>Xin chào ${receiverName},</h3>
				<p>Bạn đã nhận thành công vé sự kiện <strong>${eventName}</strong> từ <strong>${senderName}</strong>.</p>
				<p>Vé hiện đã có sẵn trong danh mục "Vé của tôi". Bạn có thể xem thông tin chi tiết và mã QR Check-in bất cứ lúc nào.</p>
				<div style="text-align: center; margin-top: 20px;">
					<a href="${process.env.CLIENT_URL || "http://localhost:5173"}/account" style="background-color: #1F7A54; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">Xem Vé Của Tôi</a>
				</div>
				<hr style="margin-top: 30px; border: 0; border-top: 1px solid #eee;" />
				<p style="color: #666; font-size: 12px; text-align: center;">Koncert - Nền tảng kiến tạo sự kiện</p>
			</div>
		`;
	} else if (isExpired) {
		subjectSender = `Lời mời tặng vé sự kiện ${eventName} ĐÃ HẾT HẠN - Koncert`;
		htmlSender = `
			<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 8px; padding: 20px;">
				<h2 style="color: #1F7A54; text-align: center;">KONCERT</h2>
				<h3>Xin chào ${senderName},</h3>
				<p>Lời mời tặng vé sự kiện <strong>${eventName}</strong> mà bạn gửi cho <strong>${receiverEmail}</strong> đã hết hạn (quá 48 giờ).</p>
				<p>Vé đã được hệ thống tự động hoàn lại vào danh sách "Vé của tôi" của bạn.</p>
				<hr style="margin-top: 30px; border: 0; border-top: 1px solid #eee;" />
				<p style="color: #666; font-size: 12px; text-align: center;">Koncert - Nền tảng kiến tạo sự kiện</p>
			</div>
		`;
	} else {
		subjectSender = `${receiverName} đã TỪ CHỐI vé sự kiện ${eventName} - Koncert`;
		htmlSender = `
			<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 8px; padding: 20px;">
				<h2 style="color: #EF4444; text-align: center;">KONCERT</h2>
				<h3>Xin chào ${senderName},</h3>
				<p>Rất tiếc, <strong>${receiverName}</strong> đã từ chối nhận món quà là vé sự kiện <strong>${eventName}</strong> từ bạn.</p>
				<p>Vé đã được hoàn lại an toàn vào danh sách "Vé của tôi" của bạn.</p>
				<hr style="margin-top: 30px; border: 0; border-top: 1px solid #eee;" />
				<p style="color: #666; font-size: 12px; text-align: center;">Koncert - Nền tảng kiến tạo sự kiện</p>
			</div>
		`;

		subjectReceiver = `Từ chối vé sự kiện ${eventName} THÀNH CÔNG - Koncert`;
		htmlReceiver = `
			<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 8px; padding: 20px;">
				<h2 style="color: #EF4444; text-align: center;">KONCERT</h2>
				<h3>Xin chào ${receiverName},</h3>
				<p>Bạn đã thao tác từ chối nhận vé sự kiện <strong>${eventName}</strong> từ <strong>${senderName}</strong>.</p>
				<p>Vé đã được hệ thống hoàn trả lại cho người gửi. Chúng tôi cũng đã gửi một thông báo cho họ về việc này.</p>
				<hr style="margin-top: 30px; border: 0; border-top: 1px solid #eee;" />
				<p style="color: #666; font-size: 12px; text-align: center;">Koncert - Nền tảng kiến tạo sự kiện</p>
			</div>
		`;
	}

	try {
		await transporter.sendMail({ from: `"Koncert" <${process.env.EMAIL_USER}>`, to: senderEmail, subject: subjectSender, html: htmlSender });
		if (!isExpired) {
			await transporter.sendMail({ from: `"Koncert" <${process.env.EMAIL_USER}>`, to: receiverEmail, subject: subjectReceiver, html: htmlReceiver });
		}
	} catch (error) {
		console.error("Lỗi gửi email kết quả tặng vé:", error);
	}
};

export const sendInviteResultEmail = async (to, orgName, isAccepted) => {
	const subject = `Kết quả phản hồi lời mời tham gia tổ chức ${orgName} - Koncert`;
	const statusText = isAccepted ? "CHẤP NHẬN" : "TỪ CHỐI";
	const html = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 8px; padding: 20px;">
            <h2 style="color: ${isAccepted ? '#1F7A54' : '#EF4444'}; text-align: center;">KONCERT</h2>
            <h3>Xin chào,</h3>
            <p>Bạn đã thao tác <strong>${statusText}</strong> lời mời tham gia tổ chức <strong>${orgName}</strong>.</p>
            <p>Hệ thống đã ghi nhận phản hồi của bạn và thông báo cho Ban tổ chức.</p>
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
		console.error("Lỗi gửi email kết quả lời mời:", error);
	}
};

export const sendGuestTicketEmail = async (to, eventName, ticketTypeName, ticketCode, qrCodeUrl, guestName) => {
	const subject = `Vé mời tham dự sự kiện - ${eventName}`;
	const base64Data = qrCodeUrl.split("base64,")[1];

	const html = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 8px; padding: 20px;">
            <h2 style="color: #6D28D9; text-align: center;">VÉ MỜI SỰ KIỆN</h2>
            <h3>Kính gửi ${guestName},</h3>
            <p>Ban tổ chức sự kiện <strong>${eventName}</strong> trân trọng gửi đến bạn vé mời đặc biệt (Hạng vé: ${ticketTypeName}).</p>
            <div style="background-color: #f3f4f6; padding: 15px; border-radius: 8px; text-align: center; margin: 20px 0;">
                <p style="margin: 0; color: #4b5563; font-size: 14px;">Mã vé của bạn:</p>
                <h2 style="margin: 5px 0; color: #111827; letter-spacing: 2px;">${ticketCode}</h2>
                <div style="margin: 15px 0;">
                    <img src="cid:qrCodeImage" alt="QR Code" style="width: 150px; height: 150px; display: inline-block; border: 4px solid white; border-radius: 8px;" />
                </div>
                <p style="margin: 0; color: #6b7280; font-size: 12px;">Vui lòng xuất trình mã QR này khi làm thủ tục check-in tại sự kiện.</p>
            </div>
            <p>Rất hân hạnh được đón tiếp bạn!</p>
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
			attachments: [
				{
					filename: 'qrcode.png',
					content: base64Data,
					encoding: 'base64',
					cid: 'qrCodeImage'
				}
			]
		});
	} catch (error) {
		console.error("Lỗi gửi email vé khách mời:", error);
	}
};

export const sendRevokeGuestTicketEmail = async (to, eventName, guestName, reason) => {
	const subject = `Thông báo thu hồi vé tham dự sự kiện - ${eventName}`;

	const html = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 8px; padding: 20px;">
            <h2 style="color: #DC2626; text-align: center;">THÔNG BÁO THU HỒI VÉ</h2>
            <h3>Kính gửi ${guestName},</h3>
            <p>Ban tổ chức sự kiện <strong>${eventName}</strong> rất tiếc phải thông báo rằng vé mời tham dự sự kiện của bạn đã bị thu hồi.</p>
            <div style="background-color: #fef2f2; padding: 15px; border-radius: 8px; border-left: 4px solid #DC2626; margin: 20px 0;">
                <p style="margin: 0; color: #991b1b; font-size: 14px;"><strong>Lý do thu hồi:</strong></p>
                <p style="margin: 5px 0 0 0; color: #7f1d1d;">${reason}</p>
            </div>
            <p>Xin lỗi vì sự bất tiện này. Nếu bạn có bất kỳ thắc mắc nào, vui lòng liên hệ trực tiếp với Ban tổ chức.</p>
            <p>Trân trọng,</p>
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
		console.error("Lỗi gửi email thu hồi vé khách mời:", error);
	}
};

export const sendTicketStatusEmail = async (to, eventName, guestName, isLocked, reason) => {
	const subject = isLocked 
        ? `[Quan trọng] Vé sự kiện ${eventName} của bạn đã bị khóa tạm thời`
        : `Thông báo mở khóa vé sự kiện - ${eventName}`;
	const title = isLocked ? "THÔNG BÁO KHÓA VÉ" : "THÔNG BÁO MỞ KHÓA VÉ";
	const titleColor = isLocked ? "#DC2626" : "#1F7A54";

	const html = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 8px; padding: 20px;">
            <h2 style="color: ${titleColor}; text-align: center;">${title}</h2>
            <h3>Kính gửi ${guestName},</h3>
            <p>Ban tổ chức sự kiện <strong>${eventName}</strong> xin thông báo:</p>
            ${isLocked 
                ? `<p>Vé tham dự sự kiện của bạn <strong>đã bị khóa tạm thời</strong> do nghi ngờ vi phạm chính sách của chúng tôi.</p>
                   <div style="background-color: #fef2f2; padding: 15px; border-radius: 8px; border-left: 4px solid #DC2626; margin: 20px 0;">
                       <p style="margin: 0; color: #991b1b; font-size: 14px;"><strong>Lý do khóa:</strong></p>
                       <p style="margin: 5px 0 0 0; color: #7f1d1d;">${reason}</p>
                   </div>
                   <p>Trong thời gian bị khóa, mã QR của bạn sẽ không thể sử dụng để Check-in. Xin vui lòng liên hệ ngay với Ban tổ chức nếu có sự nhầm lẫn.</p>`
                : `<p>Sau quá trình rà soát, vé tham dự sự kiện của bạn <strong>đã được mở khóa</strong>.</p>
                   <div style="background-color: #f0fdf4; padding: 15px; border-radius: 8px; border-left: 4px solid #1F7A54; margin: 20px 0;">
                       <p style="margin: 0; color: #166534; font-size: 14px;"><strong>Lý do mở khóa:</strong></p>
                       <p style="margin: 5px 0 0 0; color: #14532d;">${reason}</p>
                   </div>
                   <p>Giờ đây, bạn có thể tiếp tục sử dụng mã QR của mình để Check-in sự kiện như bình thường.</p>`
            }
            <p>Trân trọng,</p>
            <hr style="margin-top: 30px; border: 0; border-top: 1px solid #eee;" />
            <p style="color: #666; font-size: 12px; text-align: center;">Koncert - Nền tảng kiến tạo sự kiện</p>
        </div>
    `;

	try {
		await transporter.sendMail({
			from: '"Koncert" <' + process.env.EMAIL_USER + '>',
			to,
			subject,
			html,
		});
	} catch (error) {
		console.error("Lỗi gửi email khóa/mở khóa vé:", error);
	}
};

export const sendPasswordChangeEmail = async (to, full_name) => {
	try {
		await transporter.sendMail({
			from: `"Koncert" <${process.env.EMAIL_USER}>`,
			to,
			subject: "Thông báo thay đổi mật khẩu - Koncert",
			html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; line-height: 1.5;">
          <h2>Xin chào ${full_name},</h2>
          <p>Mật khẩu tài khoản Koncert của bạn vừa được thay đổi thành công vào lúc ${new Date().toLocaleString("vi-VN")}.</p>
          <p style="color: red;">Nếu bạn <strong>KHÔNG</strong> thực hiện yêu cầu này, vui lòng liên hệ với bộ phận hỗ trợ của chúng tôi ngay lập tức để bảo vệ tài khoản.</p>
          <hr />
          <p style="color: #666; font-size: 12px;">Koncert - Đặt vé sự kiện trực tuyến</p>
        </div>
      `,
		});
	} catch (error) {
		console.error("Lỗi khi gửi email thông báo đổi mật khẩu:", error);
	}
};

export const sendDisputeResolutionEmail = async (to, full_name, eventName, resolution, isRefund, refundAmount) => {
	try {
		let refundText = isRefund && refundAmount > 0 
			? `<p style="color: #059669; font-weight: bold;">Hệ thống đã hoàn lại ${refundAmount} VNĐ vào ví của bạn.</p>` 
			: "";
		await transporter.sendMail({
			from: `"Koncert" <${process.env.EMAIL_USER}>`,
			to,
			subject: "Kết quả giải quyết khiếu nại - Koncert",
			html: `
				<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 8px; padding: 20px;">
					<h2 style="color: #1F7A54; text-align: center;">KONCERT</h2>
					<h3>Xin chào ${full_name},</h3>
					<p>Khiếu nại của bạn về sự kiện <strong>${eventName}</strong> đã được bộ phận Quản trị viên xử lý.</p>
					<div style="background-color: #f3f4f6; padding: 15px; border-radius: 6px; margin: 15px 0;">
						<p style="margin: 0;"><strong>Nội dung xử lý:</strong><br/>${resolution}</p>
					</div>
					${refundText}
					<p>Nếu bạn có thêm bất kỳ thắc mắc nào, vui lòng liên hệ bộ phận hỗ trợ của Koncert.</p>
					<hr style="margin-top: 30px; border: 0; border-top: 1px solid #eee;" />
					<p style="color: #666; font-size: 12px; text-align: center;">Koncert - Nền tảng kiến tạo sự kiện trực tuyến</p>
				</div>
			`,
		});
	} catch (error) {
		console.error("Lỗi khi gửi email kết quả khiếu nại:", error);
	}
};

export const sendOrganizerApprovalEmail = async (to, full_name, orgName) => {
	try {
		await transporter.sendMail({
			from: `"Koncert" <${process.env.EMAIL_USER}>`,
			to,
			subject: "Yêu cầu đăng ký Ban tổ chức của bạn đã được phê duyệt - Koncert",
			html: `
				<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 8px; padding: 20px;">
					<h2 style="color: #1F7A54; text-align: center;">KONCERT</h2>
					<h3>Xin chào ${full_name},</h3>
					<p>Yêu cầu thiết lập Ban tổ chức cho <strong>${orgName}</strong> của bạn đã được Admin phê duyệt thành công.</p>
					<p>Hiện tại bạn đã trở thành <strong>Chủ sở hữu (Owner)</strong> của tổ chức này trên hệ thống Koncert và có quyền kiến tạo sự kiện, quản lý nhân sự.</p>
					<p>Vui lòng đăng nhập lại tài khoản của bạn để trải nghiệm các tính năng dành riêng cho Ban tổ chức.</p>
					<hr style="margin-top: 30px; border: 0; border-top: 1px solid #eee;" />
					<p style="color: #666; font-size: 12px; text-align: center;">Koncert - Nền tảng kiến tạo sự kiện trực tuyến</p>
				</div>
			`,
		});
	} catch (error) {
		console.error("Lỗi khi gửi email phê duyệt tổ chức:", error);
	}
};

export const sendOrganizerRejectionEmail = async (to, full_name, orgName, reason) => {
	try {
		await transporter.sendMail({
			from: `"Koncert" <${process.env.EMAIL_USER}>`,
			to,
			subject: "Thông báo kết quả đăng ký thiết lập Ban tổ chức - Koncert",
			html: `
				<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 8px; padding: 20px;">
					<h2 style="color: #DC2626; text-align: center;">KONCERT</h2>
					<h3>Xin chào ${full_name},</h3>
					<p>Chúng tôi rất tiếc phải thông báo yêu cầu đăng ký Ban tổ chức cho đơn vị <strong>${orgName}</strong> của bạn không được phê duyệt thành công.</p>
					<p style="background-color: #fef2f2; border-left: 4px solid #ef4444; padding: 10px; color: #991b1b;">
						<strong>Lý do từ chối:</strong> ${reason}
					</p>
					<p>Nếu bạn có bất kỳ thắc mắc nào hoặc muốn cập nhật lại thông tin hồ sơ pháp lý, vui lòng liên hệ với bộ phận CSKH để được hỗ trợ.</p>
					<hr style="margin-top: 30px; border: 0; border-top: 1px solid #eee;" />
					<p style="color: #666; font-size: 12px; text-align: center;">Koncert - Nền tảng kiến tạo sự kiện trực tuyến</p>
				</div>
			`,
		});
	} catch (error) {
		console.error("Lỗi khi gửi email từ chối tổ chức:", error);
	}
};

export const sendOrganizerLockStatusEmail = async (to, full_name, orgName, lock, reason) => {
	try {
		const subject = lock
			? `[Khẩn cấp] Thông báo đình chỉ hoạt động Ban tổ chức ${orgName} - Koncert`
			: `Thông báo khôi phục hoạt động Ban tổ chức ${orgName} - Koncert`;
		const htmlContent = lock
			? `
				<p>Ban tổ chức <strong>${orgName}</strong> của bạn vừa bị tạm khóa trên hệ thống Koncert.</p>
				<p><strong>Lý do đình chỉ:</strong> <span style="color: #DC2626;">${reason}</span></p>
				<p>Trong thời gian bị khóa, toàn bộ sự kiện đang hoạt động của Ban tổ chức cũng sẽ tạm thời bị đình chỉ hiển thị và ngưng bán vé mới.</p>
				<p>Vui lòng liên hệ với bộ phận CSKH hoặc phản hồi email này để được hỗ trợ giải quyết vi phạm và khôi phục hoạt động.</p>
			`
			: `
				<p>Ban tổ chức <strong>${orgName}</strong> của bạn đã được Admin gỡ lệnh tạm khóa và khôi phục hoạt động bình thường trên hệ thống.</p>
				<p>Toàn bộ sự kiện bị khóa liên đới trước đó cũng đã được mở khóa trở lại.</p>
				<p>Chúc bạn có những sự kiện bùng nổ và thành công cùng Koncert!</p>
			`;
		await transporter.sendMail({
			from: `"Koncert" <${process.env.EMAIL_USER}>`,
			to,
			subject,
			html: `
				<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 8px; padding: 20px;">
					<h2 style="color: ${lock ? "#DC2626" : "#059669"}; text-align: center;">KONCERT</h2>
					<h3>Xin chào ${full_name},</h3>
					${htmlContent}
					<hr style="margin-top: 30px; border: 0; border-top: 1px solid #eee;" />
					<p style="color: #666; font-size: 12px; text-align: center;">Koncert - Nền tảng kiến tạo sự kiện trực tuyến</p>
				</div>
			`,
		});
	} catch (error) {
		console.error("Lỗi gửi mail lock tổ chức:", error);
	}
};

export const sendFollowerNewEventEmail = async (to, full_name, eventName, eventId) => {
	try {
		await transporter.sendMail({
			from: `"Koncert" <${process.env.EMAIL_USER}>`,
			to,
			subject: `[Koncert] Nghệ sĩ bạn yêu thích vừa có sự kiện mới!`,
			html: `
				<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 8px; padding: 20px;">
					<h2 style="color: #059669; text-align: center;">KONCERT</h2>
					<h3>Xin chào ${full_name},</h3>
					<p>Nghệ sĩ bạn đang theo dõi vừa tham gia sự kiện mới : <strong>${eventName}</strong>.</p>
					<p>Sự kiện đã chính thức được mở bán trên nền tảng Koncert. Đừng bỏ lỡ cơ hội gặp gỡ thần tượng của bạn!</p>
					<div style="text-align: center; margin: 30px 0;">
						<a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}/events/${eventId}" style="background-color: #2EB87E; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold;">Xem ngay</a>
					</div>
					<hr style="margin-top: 30px; border: 0; border-top: 1px solid #eee;" />
					<p style="color: #6b7280; font-size: 12px; text-align: center;">Bạn nhận được email này vì bạn đang theo dõi nghệ sĩ trên nền tảng Koncert.</p>
				</div>
			`,
		});
	} catch (error) {
		console.error("Lỗi gửi mail thông báo cho follower:", error);
	}
};

export const sendEventApprovalStatusEmail = async (to, full_name, eventName, approved, reason) => {
	try {
		const subject = approved
			? `[Koncert] Chúc mừng! Sự kiện "${eventName}" đã được phê duyệt`
			: `[Koncert] Yêu cầu duyệt sự kiện "${eventName}" bị từ chối`;

		const htmlContent = approved
			? `<p>Sự kiện <strong>${eventName}</strong> của bạn đã được Admin kiểm duyệt thành công và hiện đang hiển thị (published) trên hệ thống.</p>
			   <p>Chúc sự kiện của bạn diễn ra thành công tốt đẹp!</p>`
			: `<p>Yêu cầu kiểm duyệt nội dung cho sự kiện <strong>${eventName}</strong> của bạn không được Admin thông qua.</p>
			   <p style="background-color: #fef2f2; border-left: 4px solid #ef4444; padding: 10px; color: #991b1b;">
				   <strong>Lý do từ chối:</strong> ${reason}
			   </p>
			   <p>Vui lòng đăng nhập vào hệ thống quản lý Ban tổ chức để cập nhật lại thông tin sự kiện và gửi lại yêu cầu phê duyệt mới.</p>`;

		await transporter.sendMail({
			from: `"Koncert" <${process.env.EMAIL_USER}>`,
			to,
			subject,
			html: `
				<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 8px; padding: 20px;">
					<h2 style="color: ${approved ? "#059669" : "#DC2626"}; text-align: center;">KONCERT</h2>
					<h3>Xin chào ${full_name},</h3>
					${htmlContent}
					<hr style="margin-top: 30px; border: 0; border-top: 1px solid #eee;" />
					<p style="color: #666; font-size: 12px; text-align: center;">Koncert - Nền tảng kiến tạo sự kiện trực tuyến</p>
				</div>
			`,
		});
	} catch (error) {
		console.error("Lỗi gửi mail kiểm duyệt sự kiện:", error);
	}
};

export const sendEventLockStatusEmail = async (to, full_name, eventName, lock, reason) => {
	try {
		const subject = lock
			? `[Koncert] CẢNH BÁO: Sự kiện "${eventName}" đã bị đình chỉ hoạt động`
			: `[Koncert] THÔNG BÁO: Sự kiện "${eventName}" đã được mở khóa`;

		const htmlContent = lock
			? `<p>Rất tiếc phải thông báo rằng sự kiện <strong>${eventName}</strong> của bạn đã bị Admin hệ thống đình chỉ hoạt động.</p>
			   <p style="background-color: #fef2f2; border-left: 4px solid #ef4444; padding: 10px; color: #991b1b;">
				   <strong>Lý do đình chỉ:</strong> ${reason}
			   </p>
			   <p>Khán giả sẽ không thể tiếp tục đặt vé cho sự kiện này. Vui lòng liên hệ với bộ phận hỗ trợ của Koncert để được giải quyết.</p>`
			: `<p>Sự kiện <strong>${eventName}</strong> của bạn đã được Admin gỡ bỏ lệnh đình chỉ.</p>
			   <p>Sự kiện hiện đã hoạt động bình thường trở lại trên nền tảng (published) và khán giả có thể tiếp tục mua vé.</p>`;

		await transporter.sendMail({
			from: `"Koncert" <${process.env.EMAIL_USER}>`,
			to,
			subject,
			html: `
				<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 8px; padding: 20px;">
					<h2 style="color: ${lock ? "#DC2626" : "#059669"}; text-align: center;">KONCERT</h2>
					<h3>Xin chào ${full_name},</h3>
					${htmlContent}
					<hr style="margin-top: 30px; border: 0; border-top: 1px solid #eee;" />
					<p style="color: #666; font-size: 12px; text-align: center;">Koncert - Nền tảng kiến tạo sự kiện trực tuyến</p>
				</div>
			`,
		});
	} catch (error) {
		console.error("Lỗi gửi mail lock sự kiện:", error);
	}
};

export const sendEventCancellationStatusEmail = async (to, full_name, eventName, approved, reason) => {
	try {
		const subject = approved
			? `[Koncert] THÔNG BÁO: Yêu cầu hủy sự kiện "${eventName}" đã được phê duyệt`
			: `[Koncert] THÔNG BÁO: Yêu cầu hủy sự kiện "${eventName}" bị từ chối`;

		const htmlContent = approved
			? `<p>Yêu cầu hủy sự kiện <strong>${eventName}</strong> của bạn đã được Ban quản trị phê duyệt thành công.</p>
			   <p>Sự kiện chính thức chuyển sang trạng thái <strong>Đã hủy (cancelled)</strong>. Hệ thống sẽ tiến hành các thủ tục hoàn tiền cho khán giả theo quy định.</p>`
			: `<p>Rất tiếc, yêu cầu hủy sự kiện <strong>${eventName}</strong> của bạn đã bị Ban quản trị từ chối.</p>
			   <p style="background-color: #fef2f2; border-left: 4px solid #ef4444; padding: 10px; color: #991b1b;">
				   <strong>Lý do từ chối hủy:</strong> ${reason || "Không đủ điều kiện hủy sự kiện theo quy định."}
			   </p>
			   <p>Sự kiện đã được khôi phục về trạng thái <strong>Hoạt động (published)</strong> bình thường trên hệ thống.</p>`;

		await transporter.sendMail({
			from: `"Koncert" <${process.env.EMAIL_USER}>`,
			to,
			subject,
			html: `
				<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 8px; padding: 20px;">
					<h2 style="color: ${approved ? "#059669" : "#DC2626"}; text-align: center;">KONCERT</h2>
					<h3>Xin chào ${full_name},</h3>
					${htmlContent}
					<hr style="margin-top: 30px; border: 0; border-top: 1px solid #eee;" />
					<p style="color: #666; font-size: 12px; text-align: center;">Koncert - Nền tảng kiến tạo sự kiện trực tuyến</p>
				</div>
			`,
		});
	} catch (error) {
		console.error("Lỗi gửi mail cancellation status sự kiện:", error);
	}
};

export const sendOrderConfirmationEmail = async (email, order, tickets, event) => {
	try {
		const attachments = tickets.map((ticket) => {
			const base64Data = ticket.qrCodeUrl.replace(/^data:image\/\w+;base64,/, "");
			return {
				filename: `ticket-${ticket.ticketCode}.png`,
				content: base64Data,
				encoding: "base64",
				cid: `qr-${ticket.ticketCode}`
			};
		});

		const formattedDate = new Date(order.createdAt).toLocaleString("vi-VN");
		const totalAmount = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(order.totalAmount);
		
		let ticketsHtml = "";
		tickets.forEach((ticket) => {
			ticketsHtml += `
				<div style="border: 1px dashed #ccc; padding: 15px; margin-bottom: 15px; border-radius: 8px; background-color: #f9fafb;">
					<table style="width: 100%;">
						<tr>
							<td style="width: 70%;">
								<h4 style="margin: 0 0 10px 0; color: #1F7A54;">Mã vé: ${ticket.ticketCode}</h4>
								<p style="margin: 5px 0;"><strong>Vị trí:</strong> ${ticket.seat || "Tự do"}</p>
								<p style="margin: 5px 0;"><strong>Giá vé:</strong> ${new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(ticket.purchasePrice)}</p>
							</td>
							<td style="width: 30%; text-align: right;">
								<img src="cid:qr-${ticket.ticketCode}" alt="QR Code" style="width: 100px; height: 100px; border-radius: 4px;" />
							</td>
						</tr>
					</table>
				</div>
			`;
		});

		const html = `
			<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 8px; padding: 20px;">
				<h2 style="color: #1F7A54; text-align: center;">Xác nhận đặt vé thành công!</h2>
				<p>Xin chào,</p>
				<p>Cảm ơn bạn đã đặt vé qua <strong>Koncert</strong>. Dưới đây là thông tin đơn hàng và vé điện tử của bạn:</p>
				
				<div style="background-color: #f3f4f6; padding: 15px; border-radius: 8px; margin: 20px 0;">
					<h3 style="margin-top: 0; color: #374151;">Hóa đơn điện tử</h3>
					<table style="width: 100%; border-collapse: collapse; font-size: 14px;">
						<tr><td style="padding: 5px 0;"><strong>Sự kiện:</strong></td><td style="text-align: right;">${event.title}</td></tr>
						<tr><td style="padding: 5px 0;"><strong>Mã đơn hàng:</strong></td><td style="text-align: right;">${order._id}</td></tr>
						<tr><td style="padding: 5px 0;"><strong>Ngày đặt:</strong></td><td style="text-align: right;">${formattedDate}</td></tr>
						<tr><td style="padding: 5px 0;"><strong>Số lượng vé:</strong></td><td style="text-align: right;">${tickets.length}</td></tr>
						<tr><td style="padding: 5px 0;"><strong>Phương thức:</strong></td><td style="text-align: right;">${order.paymentMethod}</td></tr>
						<tr><td colspan="2"><hr style="border: 0; border-top: 1px solid #ddd; margin: 10px 0;" /></td></tr>
						<tr>
							<td style="padding: 5px 0; font-size: 16px;"><strong>Tổng thanh toán:</strong></td>
							<td style="text-align: right; font-size: 16px; color: #1F7A54;"><strong>${totalAmount}</strong></td>
						</tr>
					</table>
				</div>

				<h3 style="color: #374151; border-bottom: 2px solid #1F7A54; padding-bottom: 5px; display: inline-block;">Vé điện tử của bạn</h3>
				${ticketsHtml}

				<p style="margin-top: 20px;">Vui lòng xuất trình mã QR tại sự kiện để được kiểm soát viên quét vé vào cổng.</p>
				<hr style="margin-top: 30px; border: 0; border-top: 1px solid #eee;" />
				<p style="color: #666; font-size: 12px; text-align: center;">Koncert - Nền tảng kiến tạo sự kiện trực tuyến</p>
			</div>
		`;

		await transporter.sendMail({
			from: `"Koncert" <${process.env.EMAIL_USER}>`,
			to: email,
			subject: `[Koncert] Xác nhận đơn hàng & Vé điện tử - ${event.title}`,
			html,
			attachments,
		});
	} catch (error) {
		console.error("Lỗi gửi mail xác nhận vé:", error);
	}
};

export const sendRefundNotificationEmail = async (email, full_name, eventName, amount) => {
	try {
		const formattedAmount = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(amount);
		const html = `
			<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 8px; padding: 20px;">
				<h2 style="color: #1F7A54; text-align: center;">KONCERT</h2>
				<h3>Xin chào ${full_name},</h3>
				<p>Chúng tôi rất tiếc phải thông báo rằng sự kiện <strong>${eventName}</strong> mà bạn đã mua vé đã bị hủy bởi Ban tổ chức.</p>
				<p>Hệ thống đã hoàn lại số tiền vé là <strong style="color: #1F7A54;">${formattedAmount}</strong> vào ví Koncert của bạn.</p>
				<p>Bạn có thể kiểm tra số dư ví và sử dụng số tiền này để mua vé các sự kiện khác trên hệ thống.</p>
				<hr style="margin-top: 30px; border: 0; border-top: 1px solid #eee;" />
				<p style="color: #666; font-size: 12px; text-align: center;">Koncert - Nền tảng kiến tạo sự kiện trực tuyến</p>
			</div>
		`;

		await transporter.sendMail({
			from: `"Koncert" <${process.env.EMAIL_USER}>`,
			to: email,
			subject: `[Koncert] THÔNG BÁO HOÀN TIỀN VÉ - Sự kiện ${eventName}`,
			html,
		});
	} catch (error) {
		console.error("Lỗi gửi mail hoàn tiền vé:", error);
	}
};

export const sendOrganizerOrderCancelledEmail = async (email, orgName, eventName, orderId, refundAmount, reason) => {
	try {
		const formattedAmount = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(refundAmount);
		const html = `
			<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 8px; padding: 20px;">
				<h2 style="color: #ea580c; text-align: center;">KONCERT - THÔNG BÁO HỦY ĐƠN HÀNG</h2>
				<h3>Xin chào ${orgName},</h3>
				<p>Hệ thống Koncert thông báo: Đơn hàng <strong style="font-family: monospace;">${orderId}</strong> thuộc sự kiện <strong>${eventName}</strong> của bạn đã bị hủy bởi Ban quản trị hệ thống.</p>
				<div style="background-color: #fff7ed; padding: 15px; border-radius: 8px; border-left: 4px solid #ea580c; margin: 20px 0;">
					<p style="margin: 0 0 10px 0;"><strong>Lý do hủy:</strong> ${reason}</p>
					<p style="margin: 0; color: #ea580c;"><strong>Doanh thu sự kiện bị trừ:</strong> -${formattedAmount} VNĐ</p>
				</div>
				<p>Số tiền này đã được hệ thống tự động hoàn trả về ví nội bộ của người mua vé.</p>
				<p>Nếu bạn có bất kỳ thắc mắc nào về quyết định này, vui lòng liên hệ với bộ phận hỗ trợ của Koncert để được giải đáp.</p>
				<hr style="margin-top: 30px; border: 0; border-top: 1px solid #eee;" />
				<p style="color: #666; font-size: 12px; text-align: center;">Koncert - Nền tảng kiến tạo sự kiện trực tuyến</p>
			</div>
		`;

		await transporter.sendMail({
			from: `"Koncert" <${process.env.EMAIL_USER}>`,
			to: email,
			subject: `[Koncert] THÔNG BÁO HỦY ĐƠN HÀNG - Sự kiện ${eventName}`,
			html,
		});
	} catch (error) {
		console.error("Lỗi gửi mail hủy đơn cho BTC:", error);
	}
};
