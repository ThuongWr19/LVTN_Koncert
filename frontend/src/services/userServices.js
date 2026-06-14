import axiosInstance from "./axiosInstance";

const userServices = {
	getMe: () => axiosInstance.get("/users/me"),
	updateMe: (formData) => axiosInstance.put("/users/me", formData),
	changePassword: (data) => axiosInstance.post("users/me/change-password", data),
	checkFollowArtist: (id) => axiosInstance.get(`/users/artists/${id}/follow`),
	toggleFollowArtist: (id) => axiosInstance.post(`/users/artists/${id}/follow`),
	getFollowedArtists: () => axiosInstance.get(`/users/artists/following`),
};

export default userServices;
