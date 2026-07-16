import Modal from "./Modal";
import Button from "./Button";
import { AlertCircle } from "lucide-react";

const ConfirmModal = ({ isOpen, onClose, onConfirm, title, message, confirmText = "Xác nhận", cancelText = "Hủy", isDanger = true }) => {
    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={title}
            icon={AlertCircle}
            iconColor={isDanger ? "text-red-500" : "text-blue-500"}
            footer={
                <>
                    <Button variant="outline" onClick={onClose} className="px-4 py-2">
                        {cancelText}
                    </Button>
                    <Button
                        onClick={() => {
                            onConfirm();
                            onClose();
                        }}
                        className={`px-4 py-2 text-white ${isDanger ? "bg-red-500 hover:bg-red-600 border-red-500" : "bg-[#2EB87E] hover:bg-[#259767] border-[#2EB87E]"}`}
                    >
                        {confirmText}
                    </Button>
                </>
            }
        >
            <p className="text-gray-600 whitespace-pre-wrap">{message}</p>
        </Modal>
    );
};

export default ConfirmModal;
