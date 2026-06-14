import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import userServices from "../../../services/userServices";
import LoadingSpinner from "../../../components/common/LoadingSpinner";
import { UserCheck, Users } from "lucide-react";
import toast from "react-hot-toast";

const ArtistFollowContent = () => {
	const [artists, setArtists] = useState([]);
	const [loading, setLoading] = useState(true);

	useEffect(() => {
		const fetchFollowedArtists = async () => {
			try {
				const response = await userServices.getFollowedArtists();
				if (response.data.success) {
					setArtists(response.data.data);
				}
			} catch (error) {
				console.error("Lỗi tải danh sách nghệ sĩ:", error);
				toast.error("Không thể tải danh sách nghệ sĩ đang theo dõi");
			} finally {
				setLoading(false);
			}
		};
		fetchFollowedArtists();
	}, []);

	const handleUnfollow = async (artistId, artistName) => {
		try {
			const res = await userServices.toggleFollowArtist(artistId);
			if (res.data.success && !res.data.isFollowing) {
				setArtists((prev) => prev.filter((a) => a._id !== artistId));
				toast.success(`Đã bỏ theo dõi ${artistName}`);
			}
		} catch (error) {
			console.error(error);
			toast.error("Đã xảy ra lỗi khi bỏ theo dõi");
		}
	};

	if (loading) {
		return (
			<div className="flex justify-center items-center py-20">
				<LoadingSpinner size="lg" />
			</div>
		);
	}

	return (
		<div className="w-full bg-white/50 backdrop-blur-sm rounded-2xl p-6 sm:p-8 shadow-[0_2px_20px_rgba(0,0,0,0.04)] border border-gray-100">
			<div className="mb-8 border-b border-gray-100 pb-6">
				<h2 className="text-2xl font-black tracking-tight text-gray-900 flex items-center gap-3">
					<Users className="w-6 h-6 text-[#1F7A54]" />
					Nghệ sĩ đang theo dõi
				</h2>
				<p className="text-sm text-gray-500 mt-2 font-medium">Quản lý danh sách các nghệ sĩ bạn yêu thích để nhận thông báo mới nhất về các sự kiện.</p>
			</div>

			{artists.length === 0 ? (
				<div className="flex flex-col items-center justify-center py-20 px-4 bg-gray-50/50 rounded-2xl border border-dashed border-gray-200">
					<div className="w-20 h-20 bg-white rounded-full shadow-sm flex items-center justify-center mb-4">
						<Users className="w-10 h-10 text-gray-300" />
					</div>
					<h3 className="text-lg font-bold text-gray-800 mb-1">Chưa theo dõi ai</h3>
					<p className="text-sm text-gray-500 text-center max-w-sm">Bạn chưa theo dõi nghệ sĩ nào. Hãy khám phá và theo dõi các nghệ sĩ để không bỏ lỡ sự kiện của họ!</p>
				</div>
			) : (
				<div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-x-6 gap-y-10">
					{artists.map((artist) => (
						<div key={artist._id} className="group relative flex flex-col items-center">
							<Link to={`/artists/${artist._id}`} className="block relative w-full aspect-square mb-4">
								<div className="w-full h-full rounded-full overflow-hidden shadow-[0_8px_24px_rgba(0,0,0,0.12)] group-hover:shadow-[0_12px_32px_rgba(31,122,84,0.3)] transition-all duration-300 transform group-hover:-translate-y-2">
									<img
										src={artist.imageUrl || "https://placehold.co/128x128/f3f4f6/111827?text=" + encodeURIComponent(artist.name[0])}
										alt={artist.name}
										className="w-full h-full object-cover"
										onError={(e) => { e.target.src = "https://placehold.co/128x128/f3f4f6/111827?text=" + encodeURIComponent(artist.name[0]); }}
									/>
								</div>
								{/* Overlay cho hình tròn */}
								<div className="absolute inset-0 rounded-full bg-black/20 opacity-0 group-hover:opacity-100 transition-all duration-300 transform group-hover:-translate-y-2 flex items-center justify-center">
									<span className="bg-white/90 text-gray-900 text-xs font-bold px-3 py-1.5 rounded-full shadow-lg backdrop-blur-sm">
										Xem hồ sơ
									</span>
								</div>
							</Link>
							
							<div className="text-center w-full px-2">
								<h3 className="font-extrabold text-base text-gray-900 truncate" title={artist.name}>
									<Link to={`/artists/${artist._id}`} className="hover:text-[#1F7A54] transition-colors">
										{artist.name}
									</Link>
								</h3>
								<p className="text-xs text-gray-500 font-medium mt-0.5 mb-3">Nghệ sĩ</p>
								
								<button
									onClick={() => handleUnfollow(artist._id, artist.name)}
									className="w-full max-w-[140px] mx-auto flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-full border border-gray-200 text-gray-600 hover:border-red-200 hover:bg-red-50 hover:text-red-600 transition-all text-xs font-bold group/btn">
									<UserCheck className="w-3.5 h-3.5 group-hover/btn:hidden" />
									<span className="group-hover/btn:hidden">Đang theo dõi</span>
									<span className="hidden group-hover/btn:inline">Bỏ theo dõi</span>
								</button>
							</div>
						</div>
					))}
				</div>
			)}
		</div>
	);
};

export default ArtistFollowContent;
