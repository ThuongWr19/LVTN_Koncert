import { useState, useEffect } from "react";
import artistService from "../../../services/artistService";

export const useArtist = () => {
    const [artists, setArtists] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchArtists = async () => {
            try {
                setLoading(true);
                const response = await artistService.getArtists();
                if (response && response.data.success) {
                    const artistData =
                        response.data?.data?.artists || response.data?.artists || response.data?.data || [];
                    setArtists(Array.isArray(artistData) ? artistData : []);
                }
            } catch (error) {
                setError(error.response?.data?.message || "Lỗi khi tải danh sách nghệ sĩ");
                console.error("Fetch Artists Error:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchArtists();
    }, []);

    return { artists, loading, error };
};
