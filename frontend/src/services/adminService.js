import axiosInstance from "./axiosInstance";

export const adminService = {
    getDashboardStats: async () => {
        const response = await axiosInstance.get("/admin/dashboard/stats");
        return response.data;
    },

    getBiDashboard: async () => {
        const response = await axiosInstance.get("/admin/bi/dashboard");
        return response.data;
    },

    exportBiData: async () => {
        const response = await axiosInstance.get("/admin/bi/export");
        return response.data;
    },

    getUserDetails: async (userId) => {
        const response = await axiosInstance.get(`/admin/users/${userId}/details`);
        return response.data;
    },

    getUserTickets: async (userId, params = {}) => {
        const response = await axiosInstance.get(`/admin/users/${userId}/tickets`, { params });
        return response.data;
    },

    getUserWalletTransactions: async (userId, params = {}) => {
        const response = await axiosInstance.get(`/admin/users/${userId}/transactions`, { params });
        return response.data;
    },

    getUsers: async () => {
        const response = await axiosInstance.get("/admin/users?limit=1000");
        return response.data;
    },

    toggleLockUser: async (userId, lock = true, reason = "") => {
        const response = await axiosInstance.put(`/admin/users/${userId}/lock`, { lock, reason });
        return response.data;
    },

    getOrganizerRequests: async (params = {}) => {
        const response = await axiosInstance.get("/admin/organizer/requests", { params });
        return response.data;
    },

    getAllOrganizations: async (params = {}) => {
        const response = await axiosInstance.get("/admin/organizers", { params });
        return response.data;
    },

    approveOrganizerRequest: async (requestId) => {
        const response = await axiosInstance.post(`/admin/organizer/requests/${requestId}/approve`);
        return response.data;
    },

    rejectOrganizerRequest: async (requestId, reason) => {
        const response = await axiosInstance.post(`/admin/organizer/requests/${requestId}/reject`, { reason });
        return response.data;
    },

    toggleLockOrganization: async (orgId, lock = true, reason = "") => {
        const response = await axiosInstance.put(`/admin/organizers/${orgId}/lock`, { lock, reason });
        return response.data;
    },

    getOrganizerDetails: async (orgId, params = {}) => {
        const response = await axiosInstance.get(`/admin/organizers/${orgId}/details`, { params });
        return response.data;
    },

    getTicketTypes: async () => {
        const response = await axiosInstance.get("/admin/ticket-types");
        return response.data;
    },

    getEvents: async (params = {}) => {
        const response = await axiosInstance.get("/admin/events", { params });
        return response.data;
    },

    getEventDetails: async (eventId) => {
        const response = await axiosInstance.get(`/admin/events/${eventId}`);
        return response.data;
    },

    getEventOrders: async (eventId, params = {}) => {
        const response = await axiosInstance.get(`/admin/events/${eventId}/orders`, { params });
        return response.data;
    },

    forceCancelEvent: async (eventId, reason) => {
        const response = await axiosInstance.post(`/admin/events/${eventId}/force-cancel`, { reason });
        return response.data;
    },

    getCancellationRequest: async (eventId) => {
        const response = await axiosInstance.get("/admin/events/cancellations", { params: { eventId, status: "pending" } });
        if (response.data?.data?.requests?.length > 0) {
            return { success: true, data: response.data.data.requests[0] };
        }
        return { success: false, message: "Không tìm thấy yêu cầu hủy" };
    },

    approveEvent: async (eventId, approved = true, reason = "") => {
        const response = await axiosInstance.post(`/admin/events/${eventId}/approve`, { approved, reason });
        return response.data;
    },

    getEventCancellationRequests: async (params = {}) => {
        const response = await axiosInstance.get("/admin/events/cancellations", { params });
        return response.data;
    },

    approveEventCancellation: async (eventId) => {
        const response = await axiosInstance.post(`/admin/events/${eventId}/cancellation/approve`);
        return response.data;
    },

    rejectEventCancellation: async (eventId, reason) => {
        const response = await axiosInstance.post(`/admin/events/${eventId}/cancellation/reject`, { reason });
        return response.data;
    },

    toggleLockEvent: async (eventId, lock = true, reason = "") => {
        const response = await axiosInstance.put(`/admin/events/${eventId}/lock`, { lock, reason });
        return response.data;
    },
    cancelOrder: async (eventId, orderId, reason) => {
        const response = await axiosInstance.post(`/admin/events/${eventId}/orders/${orderId}/cancel`, { reason });
        return response.data;
    },


    getEventTickets: async (eventId, params = {}) => {
        const response = await axiosInstance.get(`/admin/events/${eventId}/tickets`, { params });
        return response.data;
    },

    getEventTicketDetails: async (eventId, ticketId) => {
        const response = await axiosInstance.get(`/admin/events/${eventId}/tickets/${ticketId}`);
        return response.data;
    },

    getVenues: async (params = {}) => {
        const response = await axiosInstance.get("/admin/venues", { params });
        return response.data;
    },

    createVenue: async (data) => {
        const isFormData = data instanceof FormData;
        const config = isFormData ? { headers: { "Content-Type": "multipart/form-data" } } : {};
        const response = await axiosInstance.post("/admin/venues", data, config);
        return response.data;
    },

    updateVenue: async (id, data) => {
        const isFormData = data instanceof FormData;
        const config = isFormData ? { headers: { "Content-Type": "multipart/form-data" } } : {};
        const response = await axiosInstance.put(`/admin/venues/${id}`, data, config);
        return response.data;
    },

    deleteVenue: async (id) => {
        const response = await axiosInstance.delete(`/admin/venues/${id}`);
        return response.data;
    },

    getCategories: async () => {
        const response = await axiosInstance.get("/admin/categories");
        return response.data;
    },

    createCategory: async (data) => {
        const response = await axiosInstance.post("/admin/categories", data);
        return response.data;
    },

    updateCategory: async (id, data) => {
        const response = await axiosInstance.put(`/admin/categories/${id}`, data);
        return response.data;
    },

    deleteCategory: async (id) => {
        const response = await axiosInstance.delete(`/admin/categories/${id}`);
        return response.data;
    },

    getPlatformFees: async () => {
        const response = await axiosInstance.get("/admin/platform/fees");
        return response.data;
    },

    updatePlatformFee: async (data) => {
        const response = await axiosInstance.put("/admin/platform/fees", data);
        return response.data;
    },

    deletePlatformFee: async (id) => {
        const response = await axiosInstance.delete(`/admin/platform/fees/${id}`);
        return response.data;
    },

    getSettings: async () => {
        const response = await axiosInstance.get("/admin/settings");
        return response.data;
    },

    updateSettings: async (data) => {
        const response = await axiosInstance.put("/admin/settings", data);
        return response.data;
    },

    getAuditLogs: async () => {
        const response = await axiosInstance.get("/admin/audit-logs");
        return response.data;
    },

    getFinanceStats: async () => {
        const response = await axiosInstance.get("/admin/finances/stats");
        return response.data;
    },

    getWithdrawals: async (params) => {
        const response = await axiosInstance.get("/admin/finances/withdrawals", { params });
        return response.data;
    },

    approveWithdrawal: async (id, data) => {
        const response = await axiosInstance.put(`/admin/finances/withdrawals/${id}/approve`, data, {
            headers: { "Content-Type": "multipart/form-data" },
        });
        return response.data;
    },

    rejectWithdrawal: async (id, adminNote) => {
        const response = await axiosInstance.put(`/admin/finances/withdrawals/${id}/reject`, { adminNote });
        return response.data;
    },

    getUserTransactions: async (params = {}) => {
        const response = await axiosInstance.get("/admin/finances/user-transactions", { params });
        return response.data;
    },

    getOrgTransactions: async (params = {}) => {
        const response = await axiosInstance.get("/admin/finances/org-transactions", { params });
        return response.data;
    },

    topupUser: async (userId, data) => {
        const response = await axiosInstance.post(`/admin/users/${userId}/topup`, data);
        return response.data;
    },

    // ================= ADVERTISEMENT =================
    getAdvertisementPackages: async (all = false) => {
        const response = await axiosInstance.get(`/admin/advertisements/packages?all=${all}`);
        return response.data;
    },

    createAdvertisementPackage: async (data) => {
        const response = await axiosInstance.post("/admin/advertisements/packages", data);
        return response.data;
    },

    updateAdvertisementPackage: async (id, data) => {
        const response = await axiosInstance.put(`/admin/advertisements/packages/${id}`, data);
        return response.data;
    },


    // ================= VOUCHERS =================
    getSystemVouchers: async (target = "") => {
        const url = target ? `/admin/vouchers?target=${target}` : `/admin/vouchers`;
        const response = await axiosInstance.get(url);
        return response.data;
    },

    createSystemVoucher: async (data) => {
        const response = await axiosInstance.post("/admin/vouchers", data);
        return response.data;
    },

    updateSystemVoucher: async (id, data) => {
        const response = await axiosInstance.put(`/admin/vouchers/${id}`, data);
        return response.data;
    },

    getAllOrders: async (params = {}) => {
        const response = await axiosInstance.get("/admin/orders", { params });
        return response.data;
    },

    getOrderDetails: async (orderId, type = "ticket") => {
        const response = await axiosInstance.get(`/admin/orders/${orderId}?type=${type}`);
        return response.data;
    },

    cancelGlobalOrder: async (orderId, data) => {
        const response = await axiosInstance.post(`/admin/orders/${orderId}/cancel`, data);
        return response.data;
    },

    getTicketHistory: async (ticketId) => {
        const response = await axiosInstance.get(`/tickets/${ticketId}/history`);
        return response.data;
    },

    getResaleTransfers: async (params = {}) => {
        const response = await axiosInstance.get("/admin/resale", { params });
        return response.data;
    },

    getResaleOrders: async (params = {}) => {
        const response = await axiosInstance.get("/admin/resale/orders", { params });
        return response.data;
    },

    cancelResaleTransfer: async (transferId, reason) => {
        const response = await axiosInstance.post(`/admin/resale/${transferId}/cancel`, { reason });
        return response.data;
    },

    toggleEventResale: async (eventId, isResaleAllowed) => {
        const response = await axiosInstance.post(`/admin/events/${eventId}/toggle-resale`, { isResaleAllowed });
        return response.data;
    }
};

export default adminService;
