import { useState, useEffect, useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import Sidebar from "./components/Sidebar";
import ProfileContent from "./components/ProfileContent";
import TicketsContent from "./components/TicketsContent";
import ArtistFollowContent from "./components/ArtistFollowContent";
import TransactionContent from "./components/TransactionContent";
import NotificationsContent from "./components/NotificationsContent";
import WalletContent from "./components/WalletContent";
import userServices from "../../services/userServices";

const AccountPage = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const [activeTabId, setActiveTabId] = useState("profile");
    const [userProfile, setUserProfile] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const params = new URLSearchParams(location.search);
        const tab = params.get("tab");
        const validTabs = ["profile", "tickets", "artists-follow", "transactions", "notifications", "wallet"];

        if (tab && validTabs.includes(tab)) setActiveTabId(tab);
    }, [location.search]);

    const handleTabChange = (tabId) => {
        setActiveTabId(tabId);
        navigate(`/account?tab=${tabId}`, { replace: true });
    };

    const fetchProfile = useCallback(async (isRefresh = false) => {
        if (isRefresh) setLoading(false);
        try {
            const response = await userServices.getMe();
            if (response.data.success) {
                setUserProfile(response.data.data);
            }
        } catch (error) {
            if (error.response?.status !== 401) {
                toast.error("Không thể tải dữ liệu người dùng.");
                console.log("Lỗi lấy thông tin người dùng", error);
            }
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        let isMounted = true;

        const initFetch = async () => {
            try {
                const response = await userServices.getMe();
                if (isMounted && response.data.success) setUserProfile(response.data.data);
            } catch (error) {
                if (error.response?.status !== 401) {
                    toast.error("Không thể tải dữ liệu người dùng.");
                }
                console.log("Lỗi lấy thông tin người dùng", error);
            } finally {
                if (isMounted) setLoading(false);
            }
        };
        initFetch();
        return () => {
            isMounted = false;
        };
    }, []);

    const renderTabContent = () => {
        if (loading) {
            return (
                <div className="flex h-64 items-center justify-center text-emerald-700 font-medium">
                    <svg
                        className="animate-spin -ml-1 mr-3 h-5 w-5 text-emerald-700"
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                    >
                        <circle
                            className="opacity-25"
                            cx="12"
                            cy="12"
                            r="10"
                            stroke="currentColor"
                            strokeWidth="4"
                        ></circle>
                        <path
                            className="opacity-75"
                            fill="currentColor"
                            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                        ></path>
                    </svg>
                    Đang tải dữ liệu...
                </div>
            );
        }
        switch (activeTabId) {
            case "profile":
                return <ProfileContent user={userProfile} refreshProfile={fetchProfile} />;
            case "tickets":
                return <TicketsContent />;
            case "artists-follow":
                return <ArtistFollowContent />;
            case "transactions":
                return <TransactionContent />;
            case "notifications":
                return <NotificationsContent />;
            case "wallet":
                return <WalletContent user={userProfile} refreshProfile={fetchProfile} />;
            default:
                return <ProfileContent user={userProfile} refreshProfile={fetchProfile} />;
        }
    };
    return (
        <div className="w-screen lg:w-7xl lg:mx-auto">
            <div className="flex flex-col lg:flex-row">
                <Sidebar activeTabId={activeTabId} onTabChange={handleTabChange} />

                <div className="flex-1 border border-gray-500 rounded-md p-4 mt-5.5 bg-white">{renderTabContent()}</div>
            </div>
        </div>
    );
};

export default AccountPage;
