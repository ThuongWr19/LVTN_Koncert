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
		// rejected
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

	// Tách phần base64 thực sự từ chuỗi data URL (data:image/png;base64,...)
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
					cid: 'qrCodeImage' // referenced in the html img src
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
