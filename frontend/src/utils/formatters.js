export const formatCurrency = (amount) => {
    if (!amount && amount !== 0) return "0 ₫";
    return new Intl.NumberFormat("vi-VN", {
        style: "currency",
        currency: "VND",
    }).format(amount);
};

export const formatDate = (isoString, options = {}) => {
    if (!isoString) return "N/A";
    const date = new Date(isoString);
    if (options.fullDate) {
        return date.toLocaleDateString("vi-VN", {
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
        });
    }
    return date.toLocaleDateString("vi-VN");
};

export const formatDateTime = (isoString) => {
    if (!isoString) return "N/A";
    const date = new Date(isoString);
    return `${date.toLocaleDateString("vi-VN")} ${date.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}`;
};

export const formatShortDate = (isoString) => {
    if (!isoString) return "N/A";
    const date = new Date(isoString);
    return `${date.getDate()} th ${date.getMonth() + 1}`;
};

export const formatFeeValue = (type, value) => {
    if (type === "PERCENTAGE") return `${value}%`;
    return formatCurrency(value);
};
