import axiosInstance from "./axiosInstance";

export const disputeService = {
    getAdminDisputes: async (status = "all", page = 1, limit = 10) => {
        const response = await axiosInstance.get("/admin/disputes", {
            params: { status, page, limit }
        });
        return response.data;
    },

    resolveDispute: async (id, resolution, isRefund) => {
        const response = await axiosInstance.put(`/admin/disputes/${id}/resolve`, {
            resolution,
            isRefund
        });
        return response.data;
    }
};
