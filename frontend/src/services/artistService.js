import axiosInstance from "./axiosInstance";

const artistService = {
    getArtists: (params) => axiosInstance.get("/artists", { params }),
    createArtist: (data) => axiosInstance.post("/artists", data),
};

export default artistService;
