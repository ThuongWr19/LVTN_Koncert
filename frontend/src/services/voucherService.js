import axiosInstance from "./axiosInstance";

const voucherService = {
    getSystemVouchers: (target) => {
        const url = target ? `/vouchers?target=${target}` : `/vouchers`;
        return axiosInstance.get(url).then(res => res.data);
    },
    validateSystemVoucher: (data) => {
        return axiosInstance.post("/vouchers/validate", data).then(res => res.data);
    }
};

export default voucherService;
