const Input = ({ label, icon: Icon, type = "text", name, value, onChange, placeholder, required = false, ...props }) => {
	return (
		<div>
			{label && <label className="block text-xs font-bold text-gray-700 mb-1.5">{label}</label>}
			<div className="relative">
				{Icon && <Icon className="absolute left-3.5 top-3 h-5 w-5 text-gray-400" />}
				<input
					type={type}
					name={name}
					value={value}
					onChange={onChange}
					required={required}
					placeholder={placeholder}
					className="w-full pl-11 pr-4 py-2.5 bg-gray-50/50 border border-gray-200 rounded-xl focus:ring-emerald-500 outline-none transition-all text-sm"
					{...props}
				/>
			</div>
		</div>
	);
};

export default Input;
