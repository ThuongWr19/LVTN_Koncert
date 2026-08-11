import axiosInstance from "./axiosInstance";

const artistService = {
    getArtists: async (params = {}) => {
        const response = await axiosInstance.get("/artists", { params: { limit: 1000, ...params } });
        return response.data;
    },
    createArtist: async (data) => {
        const response = await axiosInstance.post("/artists", data, {
            headers: data instanceof FormData ? { "Content-Type": "multipart/form-data" } : {}
        });
        return response.data;
    },
    updateArtist: async (id, data) => {
        const response = await axiosInstance.put(`/artists/${id}`, data, {
            headers: data instanceof FormData ? { "Content-Type": "multipart/form-data" } : {}
        });
        return response.data;
    },
    deleteArtist: async (id) => {
        const response = await axiosInstance.delete(`/artists/${id}`);
        return response.data;
    },
    getArtistRequests: async (params) => {
        const response = await axiosInstance.get("/artists/requests", { params });
        return response.data;
    },
    approveArtist: async (id) => {
        const response = await axiosInstance.put(`/artists/${id}/approve`);
        return response.data;
    },
    rejectArtist: async (id, reason) => {
        const response = await axiosInstance.put(`/artists/${id}/reject`, { reason });
        return response.data;
    },
};

export default artistService;
