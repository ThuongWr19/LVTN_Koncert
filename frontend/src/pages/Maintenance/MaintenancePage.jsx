import React from "react";
import { Wrench } from "lucide-react";

export default function MaintenancePage() {
    return (
        <div className="min-h-screen bg-white flex flex-col justify-center items-center px-4 relative overflow-hidden">
            {/* Background elements */}
            <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none z-0">
                <div className="absolute -top-[20%] -left-[10%] w-[50%] h-[50%] rounded-full bg-[#1F7A54]/5 blur-[120px]"></div>
                <div className="absolute top-[60%] -right-[10%] w-[40%] h-[40%] rounded-full bg-[#1F7A54]/10 blur-[100px]"></div>
            </div>

            <div className="relative z-10 text-center max-w-2xl mx-auto">
                <div className="mb-8 flex justify-center animate-bounce">
                    <div className="p-6 bg-red-50 rounded-full text-red-500 shadow-xl shadow-red-500/10 border border-red-100">
                        <Wrench className="w-16 h-16" />
                    </div>
                </div>
                
                <h1 className="text-4xl md:text-5xl font-extrabold text-gray-900 tracking-tight mb-6">
                    Hệ thống đang bảo trì
                </h1>
                
                <p className="text-lg md:text-xl text-gray-600 leading-relaxed mb-10 max-w-lg mx-auto">
                    Chúng tôi đang tiến hành nâng cấp hệ thống để mang lại trải nghiệm tốt hơn. 
                    Quá trình này có thể mất một ít thời gian. Xin lỗi vì sự bất tiện này!
                </p>

                <div className="flex flex-col sm:flex-row justify-center gap-4">
                    <button 
                        onClick={() => window.location.href = "/"}
                        className="px-8 py-3.5 bg-[#1F7A54] text-white font-medium rounded-xl hover:bg-[#155d3e] transition-colors shadow-lg shadow-[#1F7A54]/20"
                    >
                        Thử lại
                    </button>
                    <button 
                        onClick={() => window.location.href = "mailto:support@koncert.vn"}
                        className="px-8 py-3.5 bg-gray-100 text-gray-700 font-medium rounded-xl hover:bg-gray-200 transition-colors"
                    >
                        Liên hệ hỗ trợ
                    </button>
                </div>
                
                <div className="mt-12 pt-8 border-t border-gray-100 text-sm text-gray-400">
                    <p>© {new Date().getFullYear()} Koncert. All rights reserved.</p>
                </div>
            </div>
        </div>
    );
}
