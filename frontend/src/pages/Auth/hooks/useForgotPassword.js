import { useState } from "react";
import { useNavigate } from "react-router-dom";
import authService from "../../../services/authService.js";

export const useForgotPasswordController = () => {
	const [email, setEmail] = useState("");
	const [loading, setLoading] = useState(false);
	const [message, setMessage] = useState({ text: "", type: "" });
	const navigate = useNavigate();

	const handleSubmit = async (e) => {
		e.preventDefault();
		if (!email) return setMessage({ text: "Vui lòng nhập địa chỉ email!", type: "error" });

		setLoading(true);
		setMessage({ text: "", type: "" });

		try {
			const response = await authService.forgotPassword(email);
			if (response.data.success) {
				setMessage({ text: "Mã OTP đã được gửi đến email của bạn. Đang chuyển hướng...", type: "success" });
				setTimeout(() => {
					navigate("/reset-password", { state: { email: email } });
				}, 1500);
			}
		} catch (err) {
			setMessage({
				text: err.response?.data?.message || "Có lỗi xảy ra, vui lòng thử lại",
				type: "error",
			});
		} finally {
			setLoading(false);
		}
	};

	return { email, setEmail, loading, message, handleSubmit };
};
