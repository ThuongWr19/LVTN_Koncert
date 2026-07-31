import axiosInstance from "./axiosInstance";

const publicService = {
    getEvents: (params) => axiosInstance.get("/public/events", { params }),
    getEventDetail: (id) => axiosInstance.get(`/public/events/${id}`),
    getCategories: () => axiosInstance.get("/public/categories"),
    getVenues: () => axiosInstance.get("/public/venues"),
    getArtists: (params) => axiosInstance.get("/public/artists", { params }),
    getArtistDetail: (id) => axiosInstance.get(`/public/artists/${id}`),
    getOrganizers: (params) => axiosInstance.get("/public/organizers", { params }),
    getOrganizerDetail: (id) => axiosInstance.get(`/public/organizers/${id}`),
    getEventReviews: (eventId, params) => axiosInstance.get(`/public/events/${eventId}/reviews`, { params }),
    getSettings: () => axiosInstance.get("/public/settings"),
};

export default publicService;
