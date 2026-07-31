import { OrganizerMember } from "../modules/organizers/organizer.model.js";
import { Event, EventAssignment } from "../modules/events/event.model.js";

export const role = (allowedRoles) => {
    return async (req, res, next) => {
        try {
            const member = await OrganizerMember.findOne({ userId: req.userId, status: "active" });

            if (!member) {
                if (!allowedRoles.includes("customer")) return next();
                return res
                    .status(403)
                    .json({ success: false, message: "Bạn không có quyền truy cập vào ban tổ chức." });
            }

            if (!allowedRoles.includes(member.role)) {
                return res
                    .status(403)
                    .json({ success: false, message: "Vai trò của bạn không được phép thực hiện hành động này." });
            }

            req.organizer = { orgId: member.orgId, role: member.role, memberId: member._id };
            next();
        } catch (error) {
            res.status(500).json({ success: false, message: "Lỗi phân quyền hệ thống", error: error.message });
        }
    };
};

export const checkEventPermission = (requiredRole) => {
    return async (req, res, next) => {
        try {
            const eventId = req.params.eventId;
            const { userId } = req;

            const member = await OrganizerMember.findOne({ userId, status: "active" });
            if (!member) {
                return res.status(403).json({ success: false, message: "Bạn không thuộc tổ chức nào" });
            }

            const event = await Event.findById(eventId);
            if (!event) {
                return res.status(404).json({ success: false, message: "Sự kiện không tồn tại" });
            }

            if (event.orgId.toString() !== member.orgId.toString()) {
                return res.status(403).json({ success: false, message: "Bạn không thuộc tổ chức quản lý sự kiện này" });
            }

            if (member.role === "owner") {
                req.event = event;
                req.organizer = { orgId: member.orgId, role: member.role };
                return next();
            }

            if (member.role === "manager") {
                const assignment = await EventAssignment.findOne({ eventId, managerId: userId });

                if (!assignment && requiredRole !== "staff") {
                    return res
                        .status(403)
                        .json({ success: false, message: "Bạn không được phân công quản lý sự kiện này" });
                }

                if (requiredRole === "owner") {
                    return res.status(403).json({ success: false, message: "Chỉ chủ tổ chức mới có quyền này" });
                }

                req.event = event;
                req.organizer = { orgId: member.orgId, role: member.role };
                return next();
            }

            if (member.role === "staff") {
                if (requiredRole !== "staff") {
                    return res.status(403).json({ success: false, message: "Nhân viên không có quyền này" });
                }
                req.event = event;
                req.organizer = { orgId: member.orgId, role: member.role };
                return next();
            }

            return res.status(403).json({ success: false, message: "Không đủ quyền" });
        } catch (error) {
            res.status(500).json({ success: false, message: "Lỗi phân quyền", error: error.message });
        }
    };
};
