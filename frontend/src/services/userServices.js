import axiosInstance from "./axiosInstance";

const userServices = {
	getMe: () => axiosInstance.get("/users/me"),
	updateMe: (formData) => axiosInstance.put("/users/me", formData),
	changePassword: (data) => axiosInstance.post("users/me/change-password", data),
	checkFollowArtist: (id) => axiosInstance.get(`/users/artists/${id}/follow`),
	toggleFollowArtist: (id) => axiosInstance.post(`/users/artists/${id}/follow`),
	getFollowedArtists: () => axiosInstance.get(`/users/artists/following`),
	checkFollowOrganization: (id) => axiosInstance.get(`/users/organizers/${id}/follow`),
	toggleFollowOrganization: (id) => axiosInstance.post(`/users/organizers/${id}/follow`),
	getFollowedOrganizations: () => axiosInstance.get(`/users/organizers/following`),
	addEventReview: (eventId, data) => axiosInstance.post(`/users/events/${eventId}/reviews`, data),
	getMyEventReview: (eventId) => axiosInstance.get(`/users/events/${eventId}/reviews/me`),
	getWallet: (params) => axiosInstance.get(`/users/wallet`, { params }),
	updateBankInfo: (data) => axiosInstance.put(`/users/wallet/bank`, data),
	requestWithdrawal: (data) => axiosInstance.post(`/users/wallet/withdraw`, data),
	topupWallet: (data) => axiosInstance.post(`/users/wallet/topup`, data),
};

export default userServices;
