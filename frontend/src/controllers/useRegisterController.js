import { useState } from "react";
import authService from "../services/authService.js";
import { useNavigate } from "react-router-dom";

export const useRegisterController = () => {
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

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setMessage({ text: "", type: "" });

    if (formData.password !== formData.confirmPassword) {
      return setMessage({
        text: "Mật khẩu nhập lại không khớp!",
        type: "error",
      });
    }

    const passwordRegex = /^(?=.*[A-Z])(?=.*[!@#$%^&*(),.?":{}|<>\-_]).{7,}$/;
    if (!passwordRegex.test(formData.password)) {
      return setMessage({
        text: "Mật khẩu không đủ mạnh (Cần ít nhất 1 chữ hoa, 1 ký tự đặc biệt và tối thiểu 7 ký tự).",
        type: "error",
      });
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
          text:
            response.data.message ||
            "Đăng ký thành công! Vui lòng kiểm tra email để lấy OTP.",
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
          navigate("/verify-otp", { state: { email: registeredEmail } });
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
