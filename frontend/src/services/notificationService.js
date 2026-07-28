import axiosInstance from "./axiosInstance";

const notificationService = {
	getNotifications: (params) => axiosInstance.get("/notifications", { params }),
	markAsRead: (id) => axiosInstance.put(`/notifications/${id}/read`),
	markAllAsRead: () => axiosInstance.put("/notifications/read-all"),
	deleteNotification: (id) => axiosInstance.delete(`/notifications/${id}`),
};

export default notificationService;
