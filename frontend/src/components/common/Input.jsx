const Input = ({
    label,
    icon: Icon,
    type = "text",
    name,
    value,
    onChange,
    placeholder,
    required = false,
    error,
    ...props
}) => {
    return (
        <div className="w-full">
            {label && (
                <label className="block text-xs font-bold text-gray-700 mb-1.5 select-none">
                    {label} {required && <span className="text-red-500 ml-1 text-sm">*</span>}
                </label>
            )}
            <div className="relative">
                {Icon && (
                    <Icon
                        className={`absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 transition-colors ${
                            error ? "text-red-400" : "text-gray-400"
                        }`}
                    />
                )}
                <input
                    type={type}
                    name={name}
                    value={value}
                    onChange={onChange}
                    required={required}
                    placeholder={placeholder}
                    className={`w-full ${Icon ? "pl-10" : "pl-4"} pr-4 py-2.5 bg-white border rounded-xl outline-none text-sm transition-all ${
                        error
                            ? "border-red-500 focus:ring-2 focus:ring-red-500/20 focus:border-red-500 text-red-900 placeholder-red-300"
                            : "border-gray-200 focus:ring-2 focus:ring-[#2EB87E]/20 focus:border-[#2EB87E] text-gray-900"
                    }`}
                    {...props}
                />
            </div>
            {error && (
                <p className="mt-1.5 text-xs text-red-500 font-semibold flex items-center gap-1 animate-in fade-in duration-150">
                    {error}
                </p>
            )}
        </div>
    );
};

export default Input;
