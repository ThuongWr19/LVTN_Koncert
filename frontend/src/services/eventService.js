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
	revokePublishRequest: (eventId) => axiosInstance.post(`/events/${eventId}/revoke-publish`),
	cancelEvent: (eventId, reason) => axiosInstance.post(`/events/${eventId}/cancel`, { reason }),
	getEventById: (id) => axiosInstance.get(`/events/${id}`),
	checkEligibility: (eventId) => axiosInstance.get(`/events/${eventId}/check-eligibility`),
	createDispute: (eventId, reason) => axiosInstance.post(`/events/${eventId}/dispute`, { reason }),
	getEventDashboardStats: (eventId) => axiosInstance.get(`/events/${eventId}/dashboard`),
	updateEvent: (id, formData) =>
		axiosInstance.put(`/events/${id}`, formData, {
			headers: { "Content-Type": "multipart/form-data" },
		}),
	updateGates: (eventId, gates) => axiosInstance.put(`/events/${eventId}/gates`, { gates }),
	updateStaffAssignment: (eventId, assignedStaff) => axiosInstance.put(`/events/${eventId}/staff-assignment`, { assignedStaff }),
	createTicketType: (eventId, data) => axiosInstance.post(`/events/${eventId}/ticket-types`, data),
	updateTicketType: (eventId, ticketTypeId, data) => axiosInstance.put(`/events/${eventId}/ticket-types/${ticketTypeId}`, data),
	deleteTicketType: (eventId, ticketTypeId) => axiosInstance.delete(`/events/${eventId}/ticket-types/${ticketTypeId}`),
	unlockTicketType: (eventId, ticketId) => axiosInstance.put(`/events/${eventId}/ticket-types/${ticketId}/unlock`),
	mapTicketsToSections: (eventId, mappings) => axiosInstance.post(`/events/${eventId}/seating/mapping`, { mappings }),
	uploadDescriptionImage: (formData) => axiosInstance.post("/events/upload-image", formData, { headers: { "Content-Type": "multipart/form-data" } }),
	deleteDraftEvent: (eventId) => axiosInstance.delete(`/events/${eventId}/draft`),

	getPromoCodes: (eventId) => axiosInstance.get(`/events/${eventId}/promo-codes`),
	createPromoCode: (eventId, data) => axiosInstance.post(`/events/${eventId}/promo-codes`, data),
	updatePromoCode: (eventId, promoId, data) => axiosInstance.put(`/events/${eventId}/promo-codes/${promoId}`, data),
	deletePromoCode: (eventId, promoId) => axiosInstance.delete(`/events/${eventId}/promo-codes/${promoId}`),
	
	validatePromoCode: (eventId, data) => axiosInstance.post(`/events/${eventId}/promo-codes/validate`, data),
	getPublicPromoCodes: (eventId) => axiosInstance.get(`/events/${eventId}/promo-codes/public`),
	collectPromoCode: (eventId, data) => axiosInstance.post(`/events/${eventId}/promo-codes/collect`, data),

	getGuestList: (eventId) => axiosInstance.get(`/events/${eventId}/guest-list`),
	addGuestVIP: (eventId, data) => axiosInstance.post(`/events/${eventId}/guest-list`, data),
	importGuestList: (eventId, data) => axiosInstance.post(`/events/${eventId}/guest-list/import`, data),
	issueGuestTicket: (eventId, guestId) => axiosInstance.post(`/events/${eventId}/guest-list/${guestId}/issue`),
	revokeGuestTicket: (eventId, guestId, reason) => axiosInstance.post(`/events/${eventId}/guest-list/${guestId}/revoke`, { reason }),
	resendGuestTicket: (eventId, guestId) => axiosInstance.post(`/events/${eventId}/guest-list/${guestId}/resend`),
	deleteGuest: (eventId, guestId) => axiosInstance.delete(`/events/${eventId}/guest-list/${guestId}`),

	getEventAttendees: (eventId, params) => axiosInstance.get(`/events/${eventId}/attendees`, { params }),
	lockTicket: (eventId, ticketId, reason) => axiosInstance.put(`/events/${eventId}/tickets/${ticketId}/lock`, { reason }),
	unlockTicket: (eventId, ticketId, reason) => axiosInstance.put(`/events/${eventId}/tickets/${ticketId}/unlock`, { reason }),
};

export default eventService;
