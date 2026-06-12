import React, { useEffect, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Save } from "lucide-react";
import { SeatingEditor } from "seatmap-creator";
import { adminService } from "../../services/adminService";

const SeatmapDesigner = () => {
	const { venueId } = useParams();
	const navigate = useNavigate();
	const designerRef = useRef(null);
	
	const [venueName, setVenueName] = useState("Đang tải...");
	const [loading, setLoading] = useState(true);
	const [initialLayout, setInitialLayout] = useState(null);

	useEffect(() => {
		const fetchVenue = async () => {
			try {
				const res = await adminService.getVenues({ limit: 1000 });
				if (res.success) {
    					const currentVenue = res.data.venues.find(v => v._id === venueId);
					if (currentVenue) {
						setVenueName(currentVenue.name);
						if (currentVenue.seatingLayout) {
							setInitialLayout(currentVenue.seatingLayout);
						}
					}
				}
			} catch (error) {
				console.error("Lỗi lấy thông tin rạp", error);
			} finally {
				setLoading(false);
			}
		};
		fetchVenue();
	}, [venueId]);

	useEffect(() => {
		if (!loading && designerRef.current && initialLayout) {
			
			setTimeout(() => {
				if (designerRef.current) {
					designerRef.current.setLayout(initialLayout);
				}
			}, 100);
		}
	}, [loading, initialLayout]);

	const handleSave = async () => {
		if (!designerRef.current) return;
		try {
			const layoutData = designerRef.current.getLayout();
			
			const res = await adminService.updateVenue(venueId, {
				seatingLayout: layoutData
			});

			if (res.success) {
				alert("Đã lưu sơ đồ rạp thành công!");
			}
		} catch (error) {
			console.error("Lỗi lưu sơ đồ", error);
			alert("Lỗi khi lưu sơ đồ rạp");
		}
	};

	return (
		<div className="h-screen w-full flex flex-col bg-gray-50">
			
			<div className="h-16 bg-white border-b border-gray-200 px-6 flex items-center justify-between shadow-sm z-10 shrink-0">
				<div className="flex items-center gap-4">
					<button onClick={() => navigate(-1)} className="p-2 hover:bg-gray-100 rounded-lg text-gray-600 transition-colors">
						<ArrowLeft className="w-5 h-5" />
					</button>
					<div>
						<h1 className="font-bold text-gray-900 text-lg">Thiết kế sơ đồ ghế</h1>
						<p className="text-sm text-gray-500">Địa điểm: <span className="font-medium text-blue-600">{venueName}</span></p>
					</div>
				</div>
				<div className="flex gap-3">
					<button onClick={handleSave} className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg font-medium transition-colors shadow-sm">
						<Save className="w-4 h-4" />
						Lưu sơ đồ
					</button>
				</div>
			</div>

			
			<div className="flex-1 w-full bg-gray-100 relative overflow-hidden">
				{!loading && <SeatingEditor ref={designerRef} />}
			</div>
		</div>
	);
};

export default SeatmapDesigner;
