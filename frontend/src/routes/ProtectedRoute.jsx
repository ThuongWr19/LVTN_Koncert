import { useSelector } from "react-redux";
import { Navigate, Outlet } from "react-router-dom";

export default function ProtectedRoute({ allowedRoles = [] }) {
	const { isAuthenticated, user } = useSelector((state) => state.auth);

	if (!isAuthenticated) {
		return (
			<Navigate
				to="/signin"
				replace
			/>
		);
	}

	if (allowedRoles.length > 0 && !allowedRoles.includes(user?.role)) {
		return (
			<Navigate
				to="/"
				replace
			/>
		);
	}

	return <Outlet />;
}
