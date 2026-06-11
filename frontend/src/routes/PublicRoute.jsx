import { useSelector } from "react-redux";
import { Navigate, Outlet } from "react-router-dom";

export default function PublicRoute() {
	const { isAuthenticated, user } = useSelector((state) => state.auth);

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

	return (
		<Navigate
			to="/"
			replace
		/>
	);
}
