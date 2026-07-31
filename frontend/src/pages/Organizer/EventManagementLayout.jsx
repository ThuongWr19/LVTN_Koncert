import { useState, useEffect } from "react";
import { NavLink, Outlet, useNavigate, useParams, useLocation, useOutletContext } from "react-router-dom";
import { ArrowLeft, LayoutDashboard, Ticket, Map, Tag, Users, UserCheck, Edit2 } from "lucide-react";
import eventService from "../../services/eventService";

const EventManagementLayout = () => {
    const { id } = useParams();
    const location = useLocation();
    const navigate = useNavigate();
    const [event, setEvent] = useState(null);
    const [loading, setLoading] = useState(true);

    // Scroll to top of the content area when tab changes
    useEffect(() => {
        const container = document.getElementById("organizer-main-content");
        if (container) {
            container.scrollTo({ top: 0, behavior: 'smooth' });
        }
    }, [location.pathname]);

    useEffect(() => {
        const fetchEvent = async () => {
            try {
                const response = await eventService.getEventById(id);
                if (response.data?.success) {
                    setEvent(response.data.data.event || response.data.data);
                }
            } catch (error) {
                console.error("Lỗi khi tải thông tin sự kiện", error);
            } finally {
                setLoading(false);
            }
        };
        if (id) fetchEvent();
    }, [id]);

    const { orgRole, isLoadingOrg } = useOutletContext();
    const tabs = orgRole === "staff"
        ? [
            { id: "attendees", label: "Khách tham dự / Soát vé", icon: UserCheck, path: `/organizer/events/${id}/attendees` }
        ]
        : [
            { id: "dashboard", label: "Thống kê", icon: LayoutDashboard, path: `/organizer/events/${id}/dashboard` },
            { id: "edit", label: "Chỉnh sửa", icon: Edit2, path: `/organizer/events/${id}/edit` },
            { id: "tickets", label: "Quản lý vé", icon: Ticket, path: `/organizer/events/${id}/tickets` },
            { id: "seatmap", label: "Sơ đồ ghế", icon: Map, path: `/organizer/events/${id}/seatmap` },
            { id: "promo-codes", label: "Mã giảm giá", icon: Tag, path: `/organizer/events/${id}/promo-codes` },
            { id: "guest-list", label: "Khách mời", icon: Users, path: `/organizer/events/${id}/guest-list` },
            { id: "attendees", label: "Khách tham dự", icon: UserCheck, path: `/organizer/events/${id}/attendees` },
        ];

    // Redirect staff if they try to access other tabs
    useEffect(() => {
        if (!isLoadingOrg && orgRole === "staff" && !location.pathname.includes("attendees")) {
            navigate(`/organizer/events/${id}/attendees`, { replace: true });
        }
    }, [isLoadingOrg, orgRole, location.pathname, id, navigate]);

    // Check if current route is seatmap to remove padding/margins and make it full width if desired,
    // or just let it render naturally. Since Seatmap has its own dark background and h-screen,
    // we will apply different styles to the Outlet container based on the path.
    const isSeatmap = location.pathname.includes('/seatmap');

    return (
        <div className="flex flex-col min-h-[calc(100vh-100px)]">
            {/* Header / Tabs */}
            <div className="bg-white border border-gray-200 mb-6 rounded-2xl shadow-sm overflow-hidden shrink-0">
                <div className="px-6 py-4 border-b border-gray-100 flex items-center gap-4 bg-gray-50/50">
                    <button
                        onClick={() => navigate("/organizer/events")}
                        className="w-8 h-8 flex items-center justify-center rounded-full bg-white border border-gray-200 text-gray-600 hover:bg-gray-100 transition-colors shadow-sm"
                    >
                        <ArrowLeft className="w-4 h-4" />
                    </button>
                    <div>
                        <h2 className="text-xl font-black text-gray-900 tracking-tight">
                            {loading ? "Đang tải..." : event?.name || "Chi tiết sự kiện"}
                        </h2>
                        <p className="text-xs text-gray-500 font-medium mt-0.5">Quản lý và cấu hình sự kiện của bạn</p>
                    </div>
                </div>

                <div className="px-4 pt-0 overflow-x-auto custom-scrollbar flex">
                    {tabs.map((tab) => {
                        const Icon = tab.icon;
                        const isActive = location.pathname === tab.path;
                        return (
                            <NavLink
                                key={tab.id}
                                to={tab.path}
                                className={`flex items-center gap-2 px-4 py-3 text-sm font-bold border-b-2 whitespace-nowrap transition-colors ${
                                    isActive
                                        ? "border-[#2EB87E] text-[#2EB87E]"
                                        : "border-transparent text-gray-500 hover:text-gray-900 hover:bg-gray-50"
                                }`}
                            >
                                <Icon className="w-4 h-4" />
                                {tab.label}
                            </NavLink>
                        );
                    })}
                </div>
            </div>

            {/* Content Area */}
            <div className={`flex-1 ${isSeatmap ? 'overflow-hidden rounded-2xl border border-gray-200' : ''}`}>
                <Outlet />
            </div>
        </div>
    );
};

export default EventManagementLayout;
