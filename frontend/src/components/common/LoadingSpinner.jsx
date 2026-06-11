import { Loader2Icon } from "lucide-react";

const LoadingSpinner = ({ size = "md" }) => {
	const sizes = { sm: "w-5 h-5", md: "w-8 h-8", lg: "w-12 h-12" };
	return <Loader2Icon className={`${sizes[size]} rounded-full animate-spin`} />;
};

export default LoadingSpinner;
