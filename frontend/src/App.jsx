import AppRoutes from "./routes";
import ToastProvider from "./components/common/ToastProvider";
import NavBar from "./components/layout/Navbar";
import { useLocation } from "react-router-dom";

function App() {
    const location = useLocation();
    const isAdminRoute = location.pathname.startsWith("/admin");
    const isOrganizerRoute = location.pathname === "/organizer" || location.pathname.startsWith("/organizer/");
    const isSeatingChartRoute = location.pathname.includes("/seating");
    const showNavBar = !isAdminRoute && !isOrganizerRoute && !isSeatingChartRoute;

    return (
        <div className="min-h-screen w-full bg-white relative">
            <div
                className="fixed inset-0 z-0 pointer-events-none"
                style={{
                    backgroundImage: `radial-gradient(125% 125% at 50% 90%, #ffffff 40%, #14b8a6 100%)`,
                    backgroundSize: "100% 100%",
                }}
            />
            <div className="relative z-10 flex flex-col min-h-screen">
                <ToastProvider />
                {showNavBar && <NavBar />}
                <AppRoutes />
            </div>
        </div>
    );
}
export default App;
