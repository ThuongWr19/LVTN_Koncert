import axiosInstance from "./axiosInstance";

const eventService = {
    getOrgEvents: (params) => axiosInstance.get("/events", { params }),
    getEventById: (eventId) => axiosInstance.get(`/events/${eventId}`),

    createEvent: (formData) =>
        axiosInstance.post("/events", formData, { headers: { "Content-Type": "multipart/form-data" } }),
    updateEvent: (eventId, eventData) => axiosInstance.put(`/events/${eventId}`, eventData),
    getCategories: () => axiosInstance.get("/categories"),
    getVenues: (params) => axiosInstance.get("/venues", { params }),
};

export default eventService;
