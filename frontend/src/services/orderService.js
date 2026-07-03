import axiosIntance from "./axiosInstance";

const orderService = {
    createOrder: (data) => axiosIntance.post("/orders/create", data),
    getOrderStatus: (orderId) => axiosIntance.get(`/orders/${orderId}/status`),
    getOrderDetail: (orderId) => axiosIntance.get(`/orders/${orderId}`),
    getMyOrders: () => axiosIntance.get("/orders/my-orders"),
    cancelOrder: (orderId) => axiosIntance.post(`/orders/${orderId}/cancel`),
};

export default orderService;
