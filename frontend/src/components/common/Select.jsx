import { ChevronDown } from "lucide-react";

const Select = ({
    label,
    name,
    value,
    onChange,
    options = [],
    icon: Icon,
    defaultText = "Chọn...",
    required,
    disabled,
}) => {
    return (
        <div className="w-full">
            {label && <label className="block text-xs font-bold text-gray-700 mb-1.5">{label}</label>}
            <div className="relative">
                {Icon && <Icon className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />}
                <select
                    name={name}
                    value={value}
                    onChange={onChange}
                    required={required}
                    disabled={disabled}
                    className={`w-full ${Icon ? "pl-10" : "pl-4"} pr-4 py-2.5 bg-white border border-gray-200 rounded-xl outline-none text-sm focus:border-[#2EB87E] focus:ring-2 focus:ring-[#2EB87E]/20 transition-all appearance-none cursor-pointer ${disabled ? "opacity-60 cursor-not-allowed bg-gray-50" : ""}`}
                >
                    <option value="" disabled hidden>
                        {defaultText}
                    </option>
                    {options.map((opt, index) => (
                        <option key={index} value={opt.value}>
                            {opt.label}
                        </option>
                    ))}
                </select>
                <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                    <ChevronDown className="w-5 h-5 text-gray-400" />
                </div>
            </div>
        </div>
    );
};
export default Select;
