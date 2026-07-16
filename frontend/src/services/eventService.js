import axiosInstance from "./axiosInstance";

const eventService = {
	getOrgEvents: (params) => axiosInstance.get("/events", { params }),

	createEvent: (formData) =>
		axiosInstance.post("/events", formData, {
			headers: { "Content-Type": "multipart/form-data" },
		}),
	getCategories: () => axiosInstance.get("/categories"),
	getVenues: (params) => axiosInstance.get("/venues", { params }),
	publishEvent: (eventId) => axiosInstance.post(`/events/${eventId}/publish`),
	getEventById: (id) => axiosInstance.get(`/events/${id}`),
	updateEvent: (id, formData) =>
		axiosInstance.put(`/events/${id}`, formData, {
			headers: { "Content-Type": "multipart/form-data" },
		}),
	createTicketType: (eventId, data) => axiosInstance.post(`/events/${eventId}/ticket-types`, data),
	updateTicketType: (eventId, ticketTypeId, data) => axiosInstance.put(`/events/${eventId}/ticket-types/${ticketTypeId}`, data),
	deleteTicketType: (eventId, ticketTypeId) => axiosInstance.delete(`/events/${eventId}/ticket-types/${ticketTypeId}`),
	mapTicketsToSections: (eventId, mappings) => axiosInstance.post(`/events/${eventId}/seating/mapping`, { mappings }),
	uploadDescriptionImage: (formData) => axiosInstance.post("/events/upload-image", formData, { headers: { "Content-Type": "multipart/form-data" } }),
	deleteDraftEvent: (eventId) => axiosInstance.delete(`/events/${eventId}/draft`),
};

export default eventService;
