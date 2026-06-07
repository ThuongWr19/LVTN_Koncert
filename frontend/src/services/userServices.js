import axiosInstance from "../api/axiosInstance";

const userServices = {
	getMe: () => axiosInstance.get("/users/me"),
	updateMe: (formData) => axiosInstance.put("/users/me", formData),
	changePassword: (data) => axiosInstance.post("users/me/change-password", data),
};

export default userServices;
