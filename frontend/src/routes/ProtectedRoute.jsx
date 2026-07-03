import { useSelector } from "react-redux";
import { Navigate, Outlet, useLocation } from "react-router-dom";

export default function ProtectedRoute({ allowedRoles = [] }) {
	const { isAuthenticated, user } = useSelector((state) => state.auth);
	const location = useLocation();

	if (!isAuthenticated) {
		return (
			<Navigate
				to="/signin"
				state={{ redirect: location.pathname }}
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
