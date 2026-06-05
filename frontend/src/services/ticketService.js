import axiosInstance from "../api/axiosInstance";

const ticketService = {
	getMyTickets: () => axiosInstance.get("/tickets/my-tickets"),
	getTicketDetail: (ticketId) => axiosInstance.get(`/tickets/${ticketId}`),
	cancelTicket: (ticketId, reason) => axiosInstance.post(`/tickets/${ticketId}/cancel-request`, { reason }),
	giftTicket: (ticketId, toEmail) => axiosInstance.post(`/tickets/${ticketId}/transfer/gift`, { toEmail }),
};

export default ticketService;
