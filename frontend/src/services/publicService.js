import axiosInstance from "./axiosInstance";

const publicService = {
    getEvents: (params) => axiosInstance.get("/public/events", { params }),
    getEventDetail: (id) => axiosInstance.get(`/api/public/events/${id}`),
    getCategories: () => axiosInstance.get("/public/categories"),
    getVenues: () => axiosInstance.get("/public/venues"),
};

export default publicService;
