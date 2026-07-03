import { useState } from "react";
import authService from "../../../services/authService";
import { useNavigate, useLocation } from "react-router-dom";

export const useVerifyOTP = (email) => {
	const [otpCode, setOtpCode] = useState("");
	const [loading, setLoading] = useState(false);
	const [message, setMessage] = useState({ text: "", type: "" });
	const navigate = useNavigate();
	const location = useLocation();

	const handleVerify = async (e) => {
		e.preventDefault();
		setMessage({ text: "", type: "" });

		if (!otpCode) {
			return setMessage({
				text: "Vui lòng nhập mã OTP!",
				type: "error",
			});
		}

		setLoading(true);
		try {
			const response = await authService.verifyOTP(email, otpCode);
			if (response.data.success) {
				setMessage({
					text: "Xác thực thành công! Đang chuyển hướng...",
					type: "success",
				});
				setTimeout(() => {
					navigate("/signin", { state: { redirect: location.state?.redirect } });
				}, 1500);
			}
		} catch (err) {
			setMessage({
				text: err.response?.data?.message || "Xác thực thất bại. Vui lòng thử lại.",
				type: "error",
			});
		} finally {
			setLoading(false);
		}
	};

	const handleResend = async () => {
		setMessage({ text: "", type: "" });
		try {
			const response = await authService.resendOTP(email);
			if (response.data.success) {
				setMessage({
					text: "Đã gửi lại mã OTP. Vui lòng kiểm tra email.",
					type: "success",
				});
			}
		} catch (err) {
			setMessage({
				text: err.response?.data?.message || "Gửi lại OTP thất bại.",
				type: "error",
			});
		}
	};

	return { otpCode, setOtpCode, loading, message, handleVerify, handleResend };
};
