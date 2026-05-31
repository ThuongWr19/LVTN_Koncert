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
  const subject =
    type === "verify_account"
      ? "Xác nhận tài khoản - Koncert"
      : "Đặt lại mật khẩu - Koncert";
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
