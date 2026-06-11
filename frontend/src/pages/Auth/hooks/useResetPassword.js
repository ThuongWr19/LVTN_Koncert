import { useState } from "react";
import { useNavigate } from "react-router-dom";
import authService from "../../../services/authService.js";
import { isStrongPassword, doPasswordsMatch } from "../../../utils/validators";

export const useResetPassword = (email) => {
	const [formData, setFormData] = useState({
		otpCode: "",
		newPassword: "",
		confirmPassword: "",
	});
	const [loading, setLoading] = useState(false);
	const [message, setMessage] = useState({ text: "", type: "" });
	const navigate = useNavigate();

	const handleChange = (e) => {
		const { name, value } = e.target;
		setFormData((prevData) => ({
			...prevData,
			[name]: value,
		}));
	};

	const handleSubmit = async (e) => {
		e.preventDefault();
		const { otpCode, newPassword, confirmPassword } = formData;
		if (!otpCode || !newPassword || !confirmPassword) return setMessage({ text: "Vui lòng nhập đủ thông tin!", type: "error" });

		if (!doPasswordsMatch(newPassword, confirmPassword)) return setMessage({ text: "Mật khẩu nhập lại không trùng khớp!", type: "error" });

		if (!isStrongPassword(newPassword)) return setMessage({ text: "Mật khẩu mới không đủ mạnh (Cần 1 chữ hoa, 1 ký tự đặc biệt, tối thiểu 7 ký tự)!", type: "error" });
		setLoading(true);
		setMessage({ text: "", type: "" });

		try {
			const response = await authService.resetPassword(email, otpCode, newPassword);
			if (response.data.success) {
				setMessage({ text: "Đổi mật khẩu thành công! Đang chuyển hướng...", type: "success" });
				setTimeout(() => {
					navigate("/signin");
				}, 2000);
			}
		} catch (err) {
			setMessage({
				text: err.response?.data?.message || "Mã OTP không hợp lệ hoặc đã hết hạn!",
				type: "error",
			});
		} finally {
			setLoading(false);
		}
	};

	return { formData, loading, message, handleChange, handleSubmit };
};
