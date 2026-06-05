import ProtectedRoute from "./components/ProtectedRoute.jsx";
import { Routes, Route, useLocation } from "react-router-dom";
import ToastProvider from "./components/common/ToastProvider.jsx";
import AuthLayout from "./components/layout/AuthLayout.jsx";
import NotFound from "./pages/NotFoundPage.jsx";
import HomePage from "./pages/HomePage.jsx";
import SignInPage from "./pages/LoginPage.jsx";
import SignUpPage from "./pages/RegisterPage.jsx";
import VerifyOtpPage from "./pages/VerifyOtpPage.jsx";
import ForgotPasswordPage from "./pages/ForgotPasswordPage.jsx";
import ResetPasswordPage from "./pages/ResetPasswordPage.jsx";
import AccountPage from "./pages/AccountPage.jsx";
import NavBar from "./components/layout/Navbar.jsx";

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
