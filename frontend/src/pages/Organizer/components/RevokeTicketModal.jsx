import React, { useState } from "react";
import Modal from "../../../components/common/Modal";
import Button from "../../../components/common/Button";
import { AlertTriangle } from "lucide-react";
import toast from "react-hot-toast";

const RevokeTicketModal = ({ isOpen, onClose, onConfirm }) => {
    const [reason, setReason] = useState("");

    const handleConfirm = () => {
        if (!reason.trim()) {
            toast.error("Vui lòng nhập lý do thu hồi vé!");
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
            title="Thu hồi vé khách mời"
            icon={AlertTriangle}
            iconColor="text-amber-500"
            footer={
                <>
                    <Button variant="outline" onClick={onClose} className="px-4 py-2">Hủy</Button>
                    <Button onClick={handleConfirm} className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white border-amber-500">Thu hồi vé</Button>
                </>
            }
        >
            <div className="space-y-4 mt-2 text-left">
                <p className="text-gray-600 text-sm">Việc thu hồi vé sẽ làm mất quyền tham dự của khách mời. Vui lòng cung cấp lý do để lưu lại trên hệ thống.</p>
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Lý do thu hồi <span className="text-red-500">*</span></label>
                    <textarea
                        className="w-full border border-gray-300 rounded-lg p-2.5 text-sm outline-none focus:border-amber-500 transition-colors bg-gray-50 focus:bg-white"
                        rows="3"
                        placeholder="Nhập lý do thu hồi (VD: Khách báo không đi, gửi nhầm vé...)"
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                    ></textarea>
                </div>
            </div>
        </Modal>
    );
};

export default RevokeTicketModal;
