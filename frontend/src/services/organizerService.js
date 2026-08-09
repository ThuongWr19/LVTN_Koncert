import axiosInstance from "./axiosInstance";

const organizerService = {
    becomeOrganizer: (FormData) => axiosInstance.post("/organizers/become", FormData),

    getMyOrgInfo: () => axiosInstance.get("/organizers/my-org"),
    getDashboardStats: () => axiosInstance.get("/organizers/dashboard/stats"),
    updateMyOrganization: (formData) =>
        axiosInstance.put("/organizers/my-org", formData, {
            headers: { "Content-Type": "multipart/form-data" },
        }),
    configBankAccount: (data) => axiosInstance.put("/organizers/my-org/bank-account", data),

    getOrgMembers: () => axiosInstance.get("/organizers/my-org/members"),
    inviteStaff: (data) => axiosInstance.post("/organizers/my-org/members", data),
    revokeStaff: (userId) => axiosInstance.delete(`/organizers/my-org/members/${userId}/revoke`),
    changeStaffRole: (userId, data) => axiosInstance.put(`/organizers/my-org/members/${userId}/role`, data),

    acceptInvite: (orgId) => axiosInstance.put(`/organizers/invites/${orgId}/accept`),
    rejectInvite: (orgId, reason) => axiosInstance.put(`/organizers/invites/${orgId}/reject`, { reason }),

    leaveOrganization: () => axiosInstance.delete("/organizers/my-org/leave"),
    getAssignedEvents: (userId) => axiosInstance.get(`/organizers/my-org/members/${userId}/events`),
    assignEventsToStaff: (userId, eventIds) => axiosInstance.put(`/organizers/my-org/members/${userId}/events`, { eventIds }),

    getWalletInfo: (params) => axiosInstance.get("/organizers/my-org/wallet", { params }),
    createWithdrawalRequest: (data) => axiosInstance.post("/organizers/my-org/wallet/withdraw", data),
    updateBankInfo: (data) => axiosInstance.put("/organizers/my-org/wallet/bank-info", data),
    getWithdrawalRequests: (params) => axiosInstance.get("/organizers/my-org/wallet/withdrawals", { params }),
    createTopupRequest: (amount) => axiosInstance.post("/organizers/my-org/wallet/topup", { amount }),
    getTopupStatus: (topupId) => axiosInstance.get(`/organizers/my-org/wallet/topup/${topupId}/status`),
    getWalletTransactions: (params) => axiosInstance.get("/organizers/my-org/wallet/transactions", { params }),

    getAdvertisementPackages: () => axiosInstance.get("/organizers/advertisements/packages"),
    createAdvertisementOrder: (data) => axiosInstance.post("/organizers/advertisements/orders", data),
    getEventAdvertisementOrders: (eventId) => axiosInstance.get(`/organizers/advertisements/orders/${eventId}`),
    cancelAdvertisementOrder: (orderId) => axiosInstance.post(`/organizers/advertisements/orders/${orderId}/cancel`),
};
export default organizerService;
