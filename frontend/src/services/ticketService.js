import axiosInstance from "../api/axiosInstance";

const ticketService = {
	getMyTickets: (params) => axiosInstance.get("/tickets/my-tickets", { params }),
	getTicketDetail: (ticketId) => axiosInstance.get(`/tickets/${ticketId}`),
	cancelTicket: (ticketId, reason) => axiosInstance.post(`/tickets/${ticketId}/cancel-request`, { reason }),
	giftTicket: (ticketId, toEmail) => axiosInstance.post(`/tickets/${ticketId}/transfer/gift`, { toEmail }),
	mockBuyTicket: (data) => axiosInstance.post("/tickets/mock-buy", data),
};

export default ticketService;
