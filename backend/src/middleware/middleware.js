import jwt from "jsonwebtoken";
import { SystemSetting } from "../modules/admin/admin.model.js";
export const verifyToken = (req, res, next) => {
    try {
        let token = req.header("Authorization");

        if (!token) {
            return res.status(401).json({ success: false, message: "Từ chối truy cập. Yêu cầu đăng nhập" });
        }

        if (token.startsWith("Bearer ")) {
            token = token.replace("Bearer ", "").trim();
        }

        const verified = jwt.verify(token, process.env.JWT_SECRET || "");
        req.user = verified;
        req.userId = verified.userId;
        next();
    } catch (error) {
        res.status(401).json({ success: false, message: "Token không hợp lệ hoặc đã hết hạn!" });
    }
};

export const isAdmin = (req, res, next) => {
    if (req.user && req.user.role === "admin") {
        next();
    } else {
        return res.status(403).json({ success: false, message: "Từ chối truy cập, chức năng này chỉ dành cho Admin" });
    }
};

export const checkMaintenanceMode = async (req, res, next) => {
    try {
        if (
            req.path.startsWith("/api/admin") ||
            req.path.startsWith("/api/auth") ||
            (req.path === "/api/settings" && req.method === "GET")
        ) {
            return next();
        }

        const settings = await SystemSetting.findOne();
        if (settings && settings.maintenanceMode === true) {
            return res
                .status(503)
                .json({ success: false, message: "Hệ thống đang được bảo trì để nâng cấp. Vui lòng quay lại sau!" });
        }
        next();
    } catch (error) {
        console.error("Lỗi kiểm tra bảo trì:", error);
        next();
    }
};
