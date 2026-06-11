import AppRoutes from "./routes";
import ToastProvider from "./components/common/ToastProvider";
import NavBar from "./components/layout/Navbar";
import { useLocation } from "react-router-dom";

function App() {
    const location = useLocation();
    const isAdminRoute = location.pathname.startsWith("/admin");
    const isOrganizerRoute = location.pathname.startsWith("/organizer");
    const showNavBar = !isAdminRoute && !isOrganizerRoute;

    return (
        <>
            <ToastProvider />
            {showNavBar && <NavBar />}
            <AppRoutes />
        </>
    );
}
export default App;
