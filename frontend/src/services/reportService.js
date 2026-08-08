import axiosInstance from "./axiosInstance";

export const reportService = {
    // For customers
    submitReport: async (data) => {
        const response = await axiosInstance.post("/reports", data);
        return response.data;
    },

    // For admins
    getAdminReports: async (status = "pending") => {
        const response = await axiosInstance.get("/reports/admin", { params: { status } });
        return response.data;
    },

    updateReportStatus: async (id, status) => {
        const response = await axiosInstance.patch(`/reports/admin/${id}/status`, { status });
        return response.data;
    },
};
