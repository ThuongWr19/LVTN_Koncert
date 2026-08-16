import axiosInstance from "./axiosInstance";

const ticketService = {
    getMyTickets: (params) => axiosInstance.get("/tickets/my-tickets", { params }),
    getTicketDetail: (ticketId) => axiosInstance.get(`/tickets/${ticketId}`),
    exportTicketPdf: (ticketId) => axiosInstance.get(`/tickets/${ticketId}/export`, { responseType: 'blob' }),
    cancelTicket: (ticketId, reason) => axiosInstance.post(`/tickets/${ticketId}/cancel-request`, { reason }),
    giftTicket: (ticketId, toEmail) => axiosInstance.post(`/tickets/${ticketId}/transfer/gift`, { toEmail }),
    acceptTicketTransfer: (transferId) => axiosInstance.post(`/tickets/transfers/${transferId}/accept`),
    rejectTicketTransfer: (transferId) => axiosInstance.post(`/tickets/transfers/${transferId}/reject`),
    mockBuyTicket: (data) => axiosInstance.post("/tickets/mock-buy", data),
    revokeTransfer: (ticketId) => axiosInstance.post(`/tickets/${ticketId}/revoke-transfer`),
    listTicketForResale: (ticketId, salePrice) => axiosInstance.post(`/tickets/${ticketId}/resale`, { salePrice }),
    estimateResaleFee: (salePrice) => axiosInstance.post("/tickets/resale/estimate-fee", { salePrice }),
    getResaleTicketDetail: (transferId) => axiosInstance.get(`/tickets/resale/martket/${transferId}`),
    getResaleTickets: (params) => axiosInstance.get("/tickets/resale/market", { params }),
    buyResaleTicket: (transferId, data) => axiosInstance.post(`/tickets/resale/${transferId}/buy`, data),
    checkinTicket: (data) => axiosInstance.post("/tickets/check-in", data),
    createDispute: (eventId, reason) => axiosInstance.post(`/events/${eventId}/dispute`, { reason }),
};

export default ticketService;
