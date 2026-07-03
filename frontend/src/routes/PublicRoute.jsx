import { useSelector } from "react-redux";
import { Navigate, Outlet, useLocation } from "react-router-dom";

export default function PublicRoute() {
	const { isAuthenticated, user } = useSelector((state) => state.auth);
	const location = useLocation();

	if (!isAuthenticated) {
		return <Outlet />;
	}

	if (user?.role === "admin") {
		return (
			<Navigate
				to="/admin"
				replace
			/>
		);
	} else if (user?.role === "organizer") {
		return (
			<Navigate
				to="/organizer"
				replace
			/>
		);
	}

	const redirectPath = location.state?.redirect || "/";

	return (
		<Navigate
			to={redirectPath}
			replace
		/>
	);
}
