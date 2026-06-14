import axiosIntance from "./axiosInstance";

const orderService = {
    createOrder: (data) => axiosIntance.post("/orders/create", data),
    getOrderStatus: (orderId) => axiosIntance.get(`/orders/${orderId}/status`),
    getOrderDetail: (orderId) => axiosIntance.get(`/orders/${orderId}`),
};

export default orderService;
