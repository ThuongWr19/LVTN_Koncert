import { Toaster, resolveValue, toast } from "react-hot-toast";
import { Check, X } from "lucide-react";

export default function ToastProvider() {
    return (
        <Toaster position="bottom-right">
            {(t) => (
                <div
                    className={`
						max-w-90 w-full bg-white shadow-[0_20px_50px_rgba(0,0,0,0.1)] rounded-xl pointer-events-auto flex flex-col border border-gray-800
						transform-gpu transition-all duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)]
						${t.visible ? "translate-y-0 translate-x-0 opacity-100 scale-100" : "-translate-y-2 translate-x-8 opacity-0 scale-95"}
					`}
                >
                    <div className="p-4 flex items-start gap-3 relative">
                        <button
                            onClick={() => toast.dismiss(t.id)}
                            className="absolute top-4 right-4 text-gray-400 hover:text-gray-700 transition-colors focus:outline-none"
                        >
                            <X className="w-5 h-5" strokeWidth={2} />
                        </button>

                        <div className="shrink-0 mt-0.5">
                            {t.type === "success" && (
                                <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center">
                                    <div className="w-5 h-5 rounded-full bg-green-500 flex items-center justify-center">
                                        <Check className="w-3.5 h-3.5 text-white" strokeWidth={3} />
                                    </div>
                                </div>
                            )}
                            {t.type === "error" && (
                                <div className="w-8 h-8 rounded-full bg-red-100 flex items-center justify-center">
                                    <div className="w-5 h-5 rounded-full bg-red-500 flex items-center justify-center">
                                        <X className="w-3.5 h-3.5 text-white" strokeWidth={3} />
                                    </div>
                                </div>
                            )}
                            {t.type !== "success" && t.type !== "error" && (
                                <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
                                    <div className="w-5 h-5 rounded-full bg-blue-600 flex items-center justify-center">
                                        <span className="text-white font-bold text-xs font-serif leading-none italic">
                                            i
                                        </span>
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="flex-1 pr-6 pt-1">
                            <div className="text-sm font-bold text-gray-900 leading-tight">
                                {resolveValue(t.message, t)}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </Toaster>
    );
}
