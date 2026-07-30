import axios from "axios";

import { getAccessToken, setAccessToken, removeAccessToken } from "../utils/localStorage";
import { API_BASE_URL } from "../utils/constants";

const axiosInstance = axios.create({
	baseURL: API_BASE_URL,
	withCredentials: true,
});

axiosInstance.interceptors.request.use(
	(config) => {
		const token = getAccessToken();
		if (token) config.headers.Authorization = `Bearer ${token}`;
		return config;
	},
	(error) => Promise.reject(error),
);

let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
	failedQueue.forEach((prom) => {
		if (error) prom.reject(error);
		else prom.resolve(token);
	});
	failedQueue = [];
};

axiosInstance.interceptors.response.use(
	(response) => response,
	async (error) => {
		const originalRequest = error.config;

		// Handle Maintenance Mode (503 Service Unavailable)
		if (error.response?.status === 503) {
			if (window.location.pathname !== "/maintenance" && !window.location.pathname.startsWith("/admin")) {
				window.location.href = "/maintenance";
			}
			return Promise.reject(error);
		}

		if (originalRequest.url.includes("/auth/signin")) return Promise.reject(error);

		if (error.response?.status === 401 && !originalRequest._retry) {
			if (isRefreshing) {
				return new Promise((resolve, reject) => {
					failedQueue.push({ resolve, reject });
				})
					.then((token) => {
						originalRequest.headers.Authorization = `Bearer ${token}`;
						return axiosInstance(originalRequest);
					})
					.catch((err) => Promise.reject(err));
			}
			originalRequest._retry = true;
			isRefreshing = true;

			try {
				const response = await axios.post(`${import.meta.env.VITE_API_URL || "http://localhost:5000/api"}/auth/refreshToken`, {}, { withCredentials: true });

				const newAccessToken = response.data.data.accessToken;
				setAccessToken(newAccessToken);
				processQueue(null, newAccessToken);
				originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
				return axiosInstance(originalRequest);
			} catch (refreshError) {
				processQueue(refreshError, null);
				removeAccessToken();
				localStorage.removeItem("user");
				window.location.href = "/signin";
				return Promise.reject(refreshError);
			} finally {
				isRefreshing = false;
			}
		}
		return Promise.reject(error);
	},
);

export default axiosInstance;
