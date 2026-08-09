import { SystemSetting, AuditLog } from "../admin.model.js";

// [GET] /api/system/settings
export const getSettings = async (req, res) => {
    try {
        let settings = await SystemSetting.findOne();
        if (!settings) settings = await SystemSetting.create({});
        return res.status(200).json({ success: true, data: settings });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi server:", error: error.message });
    }
}

// [PUT] /api/system/settings
export const updateSettings = async (req, res) => {
    const session = await mongoose.startSession();
    session.startTransaction();
    try {
        const { ticketHoldTime, paymentTime, maintenanceMode, minWithdrawalAmount, eventDepositFee, supportEmail, hotline } = req.body;

        if (ticketHoldTime !== undefined && (ticketHoldTime < 5 || ticketHoldTime > 30)) {
            await session.abortTransaction();
            session.endSession();
            return res
                .status(400)
                .json({ success: false, message: "Thời gian giữ vé chỉ được cài đặt từ 5 đến 30 phút" });
        }

        if (paymentTime !== undefined && (paymentTime < 5 || paymentTime > 30)) {
            await session.abortTransaction();
            session.endSession();
            return res
                .status(400)
                .json({ success: false, message: "Thời gian chờ thanh toán chỉ được cài đặt từ 5 đến 30 phút" });
        }

        let settings = await SystemSetting.findOne().session(session);
        if (!settings) settings = new SystemSetting({});

        const changes = {};
        const trackChange = (key, val) => {
            if (val !== undefined && settings[key] !== val) {
                changes[key] = { old: settings[key], new: val };
                settings[key] = val;
            }
        };

        trackChange("ticketHoldTime", ticketHoldTime);
        trackChange("paymentTime", paymentTime);
        trackChange("maintenanceMode", maintenanceMode);
        trackChange("minWithdrawalAmount", minWithdrawalAmount);
        trackChange("eventDepositFee", eventDepositFee);

        trackChange("supportEmail", supportEmail);
        trackChange("hotline", hotline);

        await settings.save({ session });

        if (Object.keys(changes).length > 0) {
            await AuditLog.create(
                [
                    {
                        actor_id: req.user.userId,
                        action: "update_system_settings",
                        target_type: "SystemSetting",
                        target_id: settings._id,
                        reason: "Admin cập nhật cấu hình hệ thống",
                        severity: "warning",
                        details: changes,
                    },
                ],
                { session },
            );
        }

        await session.commitTransaction();
        session.endSession();
        return res.status(200).json({ success: true, message: "Đã cập nhật cấu hình hệ thống", data: settings });
    } catch (error) {
        if (session.inTransaction()) await session.abortTransaction();
        session.endSession();
        return res.status(500).json({ success: false, message: "Lỗi server:", error: error.message });
    }
}

// [GET] /api/admin/audit-logs
export const getAuditLogs = async (req, res) => {
    try {
        const { targetType, actorId, severity, from, page = 1, limit = 20 } = req.query;
        const parsedPage = parseInt(page);
        const parsedLimit = parseInt(limit);
        const skip = (parsedPage - 1) * parsedLimit;

        const query = {};
        if (targetType) query.target_type = targetType;
        if (actorId) query.actor_id = actorId;
        if (severity) query.severity = severity;
        if (from) query.created_at = { $gte: new Date(from) };

        const logs = await AuditLog.find(query)
            .populate("actor_id", "full_name email role avatarUrl")
            .sort({ created_at: -1 })
            .skip(skip)
            .limit(parsedLimit);

        const total = await AuditLog.countDocuments(query);

        return res
            .status(200)
            .json({
                success: true,
                data: {
                    logs,
                    pagination: {
                        total,
                        page: parsedPage,
                        limit: parsedLimit,
                        totalPages: Math.ceil(total / parsedLimit),
                    },
                },
            });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi server:", error: error.message });
    }
}

