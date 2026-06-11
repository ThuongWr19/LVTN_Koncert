import axiosInstance from "./axiosInstance";

const publicService = {
	getEvents: (params) => axiosInstance.get("/public/events", { params }),
	getCategories: () => axiosInstance.get("/public/categories"),
	getVenues: () => axiosInstance.get("/public/venues"),
};

export default publicService;
