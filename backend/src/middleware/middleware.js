import jwt from "jsonwebtoken";

export const verifyToken = (req, res, next) => {
    try {
        let token = req.header('Authorization');

        if (!token) {
            return res.status(401).json({
                success: false,
                message: 'Từ chối truy cập. Yêu cầu đăng nhập'
            });
        }

        if (token.startsWith('Bearer ')) {
            token = token.slice(7).trimLeft();
        }

        const verified = jwt.verify(token, process.env.JWT_SECRET || '');
        req.user = verified;
        next();

    } catch (error) {
        res.status(400).json({
            success: false,
            message: 'Token không hợp lệ hoặc đã hết hạn!'
        });
    }
};
