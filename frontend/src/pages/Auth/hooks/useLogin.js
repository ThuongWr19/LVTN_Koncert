import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useDispatch } from "react-redux";
import authService from "../../../services/authService.js";
import { setCredentials } from "../../../store/slices/authSlice.js";
import toaster from "react-hot-toast";

export const useLogin = () => {
	const [formData, setFormData] = useState({ email: "", password: "" });
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState("");
	const navigate = useNavigate();
	const location = useLocation();
	const dispatch = useDispatch();

	const handleChange = (e) => {
		const { name, value } = e.target;
		setFormData((prev) => ({ ...prev, [name]: value }));
	};

	const handleLogin = async (e) => {
		e.preventDefault();
		setLoading(true);
		setError("");

		try {
			const response = await authService.signin(formData);

			if (response.data.success) {
				const { accessToken, user } = response.data.data;
				localStorage.setItem("accessToken", accessToken);
				localStorage.setItem("user", JSON.stringify(user));

				dispatch(setCredentials({ user, accessToken }));

				toaster.success("Đăng nhập thành công!");
				
				if (user.role === "admin") navigate("/admin");
				else if (user.role === "organizer") navigate("/organizer");
				else {
					const redirect = location.state?.redirect || "/";
					navigate(redirect);
				}
			}
		} catch (err) {
			setError(err.response?.data?.message || "Đăng nhập thất bại. Vui lòng thử lại!");
		} finally {
			setLoading(false);
		}
	};

	return { formData, loading, error, handleChange, handleLogin };
};
