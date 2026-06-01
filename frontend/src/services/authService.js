import axiosInstance from "../api/axiosInstance";

const authService = {
	signup: (data) => axiosInstance.post("/auth/signup", data),
	verifyOTP: (email, otpCode) => axiosInstance.post("/auth/verifyOTP", { email, otpCode }),
	resendOTP: (email) => axiosInstance.post("/auth/resendOTP", { email }),
	signin: (data) => axiosInstance.post("/auth/signin", data),
	refreshToken: () => axiosInstance.post("/auth/refreshToken"),
	logout: () => axiosInstance.post("/auth/logout"),
	forgotPassword: (email) => axiosInstance.post("/auth/forgotPassword", { email }),
	resetPassword: (email, otpCode, newPassword) => axiosInstance.post("/auth/resetPassword", { email, otpCode, newPassword }),
};

export default authService;
