const EventCard = ({ image, tag, title, venue, date, tagColor = "bg-emerald-500/50", className = "" }) => {
	return (
		<div className={`relative rounded-4xl overflow-hidden group cursor-pointer ${className}`}>
			<div
				className="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-105"
				style={{ backgroundImage: `url('${image}')` }}></div>
			<div className="absolute inset-0 bg-linear-to-t from-black/90 to-transparent"></div>
			<div className="absolute bottom-6 left-6 right-6 text-white">
				<span className={`${tagColor} backdrop-blur-sm text-[10px] font-bold px-2.5 py-1 rounded-md uppercase tracking-wider mb-3 inline-block`}>{tag}</span>
				<h4 className="text-2xl font-bold mb-1">{title}</h4>
				<p className="text-xs text-gray-300">
					{venue} • {date}
				</p>
			</div>
		</div>
	);
};

export default EventCard;
