import React, { useState } from "react";
import Modal from "../../../components/common/Modal";
import Button from "../../../components/common/Button";
import { ShieldAlert, Unlock } from "lucide-react";
import toast from "react-hot-toast";

const LockTicketModal = ({ isOpen, onClose, onConfirm, actionType }) => {
    const [reason, setReason] = useState("");

    const isLocking = actionType === "lock";

    const handleConfirm = () => {
        if (!reason.trim()) {
            toast.error("Vui lòng nhập lý do!");
            return;
        }
        onConfirm(reason);
        setReason("");
    };

    return (
        <Modal
            isOpen={isOpen}
            onClose={() => {
                setReason("");
                onClose();
            }}
            title={isLocking ? "Khóa vé gian lận" : "Mở khóa vé"}
            icon={isLocking ? ShieldAlert : Unlock}
            iconColor={isLocking ? "text-red-500" : "text-green-500"}
            footer={
                <>
                    <Button variant="outline" onClick={onClose} className="px-4 py-2">Hủy</Button>
                    <Button 
                        onClick={handleConfirm} 
                        className={`px-4 py-2 text-white ${isLocking ? "bg-red-500 hover:bg-red-600 border-red-500" : "bg-green-500 hover:bg-green-600 border-green-500"}`}
                    >
                        {isLocking ? "Xác nhận khóa" : "Xác nhận mở"}
                    </Button>
                </>
            }
        >
            <div className="space-y-4 mt-2 text-left">
                <p className="text-gray-600 text-sm">
                    {isLocking 
                        ? "Việc khóa vé sẽ ngăn chặn vé này được dùng để check-in tại sự kiện. Bạn phải nhập lý do khóa." 
                        : "Vé sau khi mở khóa sẽ hoạt động bình thường trở lại."}
                </p>
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                        Lý do {isLocking ? "khóa" : "mở"} <span className="text-red-500">*</span>
                    </label>
                    <textarea
                        className={`w-full border border-gray-300 rounded-lg p-2.5 text-sm outline-none transition-colors bg-gray-50 focus:bg-white ${isLocking ? "focus:border-red-500" : "focus:border-green-500"}`}
                        rows="3"
                        placeholder={isLocking ? "Nhập lý do (VD: Phát hiện thanh toán gian lận...)" : "Nhập lý do (VD: Khách đã xác minh thành công...)"}
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                    ></textarea>
                </div>
            </div>
        </Modal>
    );
};

export default LockTicketModal;
