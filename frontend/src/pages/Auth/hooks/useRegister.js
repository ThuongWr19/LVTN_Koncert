import { useState } from "react";
import authService from "../../../services/authService.js";
import { useNavigate, useLocation } from "react-router-dom";
import { isValidPhone, isStrongPassword, doPasswordsMatch } from "../../../utils/validators.js";
export const useRegister = () => {
	const [formData, setFormData] = useState({
		full_name: "",
		email: "",
		phone: "",
		password: "",
		confirmPassword: "",
	});
	const [loading, setLoading] = useState(false);
	const [message, setMessage] = useState({ text: "", type: "" });
	const navigate = useNavigate();
	const location = useLocation();

	const handleChange = (e) => {
		const { name, value } = e.target;
		setFormData((prev) => ({ ...prev, [name]: value }));
	};

	const handleRegister = async (e) => {
		e.preventDefault();
		setMessage({ text: "", type: "" });

		if (!doPasswordsMatch(formData.password, formData.confirmPassword)) {
			return setMessage({ text: "Mật khẩu nhập lại không khớp!", type: "error" });
		}

		if (!isStrongPassword(formData.password)) {
			return setMessage({ text: "Mật khẩu phải có ít nhất 1 chữ hoa, 1 ký tự đặc biệt và tối thiểu 7 ký tự!", type: "error" });
		}

		if (!isValidPhone(formData.phone)) {
			return setMessage({ text: "Số điện thoại không hợp lệ!", type: "error" });
		}

		setLoading(true);
		try {
			const response = await authService.signup({
				full_name: formData.full_name,
				email: formData.email,
				phone: formData.phone,
				password: formData.password,
			});

			if (response.data.success) {
				setMessage({
					text: response.data.message || "Đăng ký thành công! Vui lòng kiểm tra email để lấy OTP.",
					type: "success",
				});

				const registeredEmail = formData.email;
				setFormData({
					full_name: "",
					email: "",
					phone: "",
					password: "",
					confirmPassword: "",
				});

				setTimeout(() => {
					navigate("/verify-otp", { state: { email: registeredEmail, redirect: location.state?.redirect } });
				}, 1500);
			}
		} catch (err) {
			setMessage({
				text: err.response?.data?.message || "Đăng ký thất bại.",
				type: "error",
			});
		} finally {
			setLoading(false);
		}
	};

	return { formData, loading, message, handleChange, handleRegister };
};
