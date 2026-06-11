const TextArea = ({ label, name, value, onChange, placeholder, rows = 4, required }) => {
    return (
        <div className="w-full">
            {label && <label className="block text-xs font-bold text-gray-700 mb-1.5">{label}</label>}
            <textarea
                name={name}
                value={value}
                onChange={onChange}
                rows={rows}
                required={required}
                placeholder={placeholder}
                className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-xl outline-none focus:ring-2 focus:ring-[#2EB87E]/20 focus:border-[#2EB87E] transition-all text-sm"
            />
        </div>
    );
};

export default TextArea;
