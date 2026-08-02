import axiosInstance from "./axiosInstance";

export const adminService = {
    getDashboardStats: async () => {
        const response = await axiosInstance.get("/admin/dashboard/stats");
        return response.data;
    },

     getUserDetails: async (userId) => {
        const response = await axiosInstance.get(`/admin/users/${userId}/details`);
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

    getOrganizerRequests: async () => {
        const response = await axiosInstance.get("/admin/organizer/requests");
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

    getTicketTypes: async () => {
        const response = await axiosInstance.get("/admin/ticket-types");
        return response.data;
    },

    getEvents: async (params = {}) => {
        const response = await axiosInstance.get("/admin/events", { params });
        return response.data;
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

    toggleEventFeatured: async (eventId, isFeatured) => {
        const response = await axiosInstance.put(`/admin/events/${eventId}/featured`, { isFeatured });
        return response.data;
    },

    getVenues: async (params = {}) => {
        const response = await axiosInstance.get("/admin/venues", { params });
        return response.data;
    },

    createVenue: async (data) => {
        const response = await axiosInstance.post("/admin/venues", data);
        return response.data;
    },

    updateVenue: async (id, data) => {
        const response = await axiosInstance.put(`/admin/venues/${id}`, data);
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
};
