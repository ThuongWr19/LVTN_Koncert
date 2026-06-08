import ProtectedRoute from "./components/ProtectedRoute.jsx";
import { Routes, Route, useLocation, Navigate } from "react-router-dom";
import ToastProvider from "./components/common/ToastProvider.jsx";
import AuthLayout from "./components/layout/AuthLayout.jsx";
import NotFound from "./pages/NotFound/NotFound.jsx";
import HomePage from "./pages/HomePage.jsx";
import SignInPage from "./pages/LoginPage.jsx";
import SignUpPage from "./pages/RegisterPage.jsx";
import VerifyOtpPage from "./pages/VerifyOtpPage.jsx";
import ForgotPasswordPage from "./pages/ForgotPasswordPage.jsx";
import ResetPasswordPage from "./pages/ResetPasswordPage.jsx";
import AccountPage from "./pages/Account/Account.jsx";
import NavBar from "./components/layout/Navbar.jsx";
import AdminLayout from "./components/layout/AdminLayout.jsx";
import UserManagementPage from "./pages/Admin/UserManagement.jsx";
import EventApprovalPage from "./pages/Admin/EventApproval.jsx";
import DashboardPage from "./pages/Admin/Dashboard.jsx";
import OrganizerManagementPage from "./pages/Admin/OrganizerManagement.jsx";
import VenueCategoryPage from "./pages/Admin/VenueCategory.jsx";
import PlatformFeesPage from "./pages/Admin/SystemSettings/PlatformFees.jsx";
import SystemSettingsPage from "./pages/Admin/SystemSettings/SystemSettings.jsx";
import AuditLogsPage from "./pages/Admin/AuditLogs.jsx";
import OrganizerLayout from "./components/layout/OrganizerLayout.jsx";
import OrgDashboardPage from "./pages/Organizer/DashboardPage.jsx";
import EventsPage from "./pages/Organizer/EventsPage.jsx";
import StaffPage from "./pages/Organizer/StaffPage.jsx";
import FinancePage from "./pages/Organizer/FinancePage.jsx";
import BecomeOrganizerPage from "./pages/Organizer/BecomeOrganizerPage.jsx";

function App() {
	const location = useLocation();
	const isAdminRoute = location.pathname.startsWith("/admin");
	const isOrganizerRoute = location.pathname.startsWith("/organizer");
	const showNavBar = !isAdminRoute && !isOrganizerRoute;

	return (
		<>
			<ToastProvider />
			{showNavBar && <NavBar />}
			<Routes>
				<Route element={<ProtectedRoute />}>
					<Route
						path="/account"
						element={<AccountPage />}
					/>
					<Route
						path="/become"
						element={<BecomeOrganizerPage />}
					/>
				</Route>

				<Route element={<ProtectedRoute />}>
					<Route
						path="/admin"
						element={<AdminLayout />}>
						<Route
							index
							element={
								<Navigate
									to="dashboard"
									replace
								/>
							}
						/>
						<Route
							path="dashboard"
							element={<DashboardPage />}
						/>
						<Route
							path="users"
							element={<UserManagementPage />}
						/>
						<Route
							path="organizers"
							element={<OrganizerManagementPage />}
						/>
						<Route
							path="events"
							element={<EventApprovalPage />}
						/>
						<Route
							path="venues"
							element={<VenueCategoryPage />}
						/>
						<Route
							path="fees"
							element={<PlatformFeesPage />}
						/>
						<Route
							path="settings"
							element={<SystemSettingsPage />}
						/>
						<Route
							path="audit-logs"
							element={<AuditLogsPage />}
						/>
						<Route
							path="*"
							element={<div className="p-8 text-center text-gray-500">Trang đang được xây dựng</div>}
						/>
					</Route>
				</Route>

				<Route element={<ProtectedRoute allowedRoles={"organizer"} />}>
					<Route
						path="/organizer"
						element={<OrganizerLayout />}>
						<Route
							index
							element={
								<Navigate
									to="dashboard"
									replace
								/>
							}
						/>
						<Route
							path="dashboard"
							element={<OrgDashboardPage />}
						/>
						<Route
							path="events"
							element={<EventsPage />}
						/>
						<Route
							path="staff"
							element={<StaffPage />}
						/>
						<Route
							path="finance"
							element={<FinancePage />}
						/>
					</Route>
				</Route>

				<Route element={<AuthLayout />}>
					<Route
						path="/"
						element={<HomePage />}
					/>
					<Route
						path="/signin"
						element={<SignInPage />}
					/>
					<Route
						path="/signup"
						element={<SignUpPage />}
					/>
					<Route
						path="/verify-otp"
						element={<VerifyOtpPage />}
					/>
					<Route
						path="/forgot-password"
						element={<ForgotPasswordPage />}
					/>
					<Route
						path="/reset-password"
						element={<ResetPasswordPage />}
					/>
				</Route>
				<Route
					path="*"
					element={<NotFound />}
				/>
			</Routes>
		</>
	);
}

export default App;
