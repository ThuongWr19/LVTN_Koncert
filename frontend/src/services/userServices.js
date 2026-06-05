import axiosInstance from "../api/axiosInstance";

const userServices = {
	getMe: () => axiosInstance.get("/users/me"),
	updateMe: (formData) =>
		axiosInstance.put("/users/me", formData, {
			headers: { "Content-Type": "multipart/form-data" },
		}),
	changePassword: (data) => axiosInstance.post("users/me/change-password", data),
};

export default userServices;
