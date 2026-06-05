const Button = ({ children, onClick, type = "button", disabled = false, className = "", variant = "primary", ...props }) => {
	const baseStyle = "w-full font-bold py-3 rounded-xl transition-colors mt-6 text-sm shadow-md flex items-center justify-center";
	const variants = {
		primary: "text-white bg-[#1F7A54] hover:bg-emerald-800 disabled:bg-gray-400",
		outline: "text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 disabled:bg-gray-100",
		danger: "text-white bg-red-600 hover:bg-red-700 disabled:bg-red-300",
	};

	return (
		<button
			type={type}
			onClick={onClick}
			disabled={disabled}
			className={`${baseStyle} ${variants[variant]} ${className}`}
			{...props}>
			{children}
		</button>
	);
};

export default Button;
