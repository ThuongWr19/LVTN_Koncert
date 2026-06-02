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
        req.userId = verified.userId
        next();

    } catch (error) {
        res.status(400).json({
            success: false,
            message: 'Token không hợp lệ hoặc đã hết hạn!'
        });
    }
};


export const isAdmin = (req, res, next) => {
    if(req.user && req.user.role === 'admin'){
        next();
    }else {
        return res.status(403).json({
            success:false,
            message: 'Từ chối truy cập, chức năng này chỉ dành cho Admin'
        });
    }
}
