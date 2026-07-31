import { X } from "lucide-react";

const Modal = ({
    isOpen,
    onClose,
    title,
    icon: Icon,
    iconColor = "text-gray-900",
    children,
    footer,
    zIndex = "z-50",
}) => {
    if (!isOpen) return null;

    const handleBackdropClick = (e) => {
        if (e.target === e.currentTarget) onClose();
    };

    return (
        <div
            className={`fixed inset-0 ${zIndex} flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm transition-opacity`}
            onMouseDown={handleBackdropClick}
        >
            <div
                className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex justify-between items-center p-5 border-b border-gray-100">
                    <h3 className="font-bold text-lg text-gray-900 flex items-center gap-2">
                        {Icon && <Icon className={`w-5 h-5 ${iconColor}`} />} {title}
                    </h3>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
                        <X className="w-5 h-5" />
                    </button>
                </div>
                <div className="p-5">{children}</div>
                {footer && (
                    <div className="flex items-center justify-end gap-3 p-5 bg-gray-50 border-t border-gray-100">
                        {footer}
                    </div>
                )}
            </div>
        </div>
    );
};

export default Modal;
