import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { User, Building2, Check, Search } from "lucide-react";
import publicService from "../../services/publicService";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import Footer from "../../components/layout/Footer";

const ArtistsOrganizersPage = () => {
    const [artists, setArtists] = useState([]);
    const [organizers, setOrganizers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");

    useEffect(() => {
        const fetchData = async () => {
            try {
                window.scrollTo(0, 0);
                const [artistRes, orgRes] = await Promise.all([
                    publicService.getArtists({ limit: 50 }),
                    publicService.getOrganizers({ limit: 50 })
                ]);
                setArtists(artistRes.data?.data || []);
                setOrganizers(orgRes.data?.data || []);
            } catch (error) {
                console.error(error);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, []);

    return (
        <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
            <div className="bg-white border-b border-gray-100 pt-10 pb-8 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
                <div className="absolute top-0 left-1/4 w-96 h-96 bg-[#1F7A54]/5 rounded-full blur-3xl -z-10 pointer-events-none"></div>
                <div className="max-w-7xl mx-auto relative z-10 text-center">
                    <h1 className="text-3xl md:text-4xl font-black text-gray-900 tracking-tight">
                        Nghệ sĩ & Ban tổ chức
                    </h1>
                    <p className="text-gray-500 mt-3 text-base font-medium max-w-2xl mx-auto">
                        Khám phá và theo dõi những gương mặt đồng hành cùng các sự kiện hàng đầu trên hệ thống của chúng tôi.
                    </p>
                    
                    <div className="mt-8 max-w-xl mx-auto relative">
                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                            <Search className="h-5 w-5 text-gray-400" />
                        </div>
                        <input
                            type="text"
                            placeholder="Tìm kiếm nghệ sĩ hoặc ban tổ chức..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="block w-full pl-11 pr-4 py-3.5 bg-white border border-gray-200 rounded-full text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#1F7A54] focus:border-transparent shadow-sm transition-all text-sm"
                        />
                    </div>
                </div>
            </div>

            <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-12">
                {loading ? (
                    <div className="flex justify-center items-center py-20">
                        <LoadingSpinner />
                    </div>
                ) : (
                    <div className="space-y-16">
                        {(() => {
                            const filteredArtists = artists.filter(a => a.name.toLowerCase().includes(searchTerm.toLowerCase()));
                            const filteredOrganizers = organizers.filter(o => o.name.toLowerCase().includes(searchTerm.toLowerCase()));
                            
                            if (filteredArtists.length === 0 && filteredOrganizers.length === 0) {
                                return (
                                    <div className="text-center py-20 text-gray-500">
                                        Không tìm thấy nghệ sĩ hay ban tổ chức nào khớp với "{searchTerm}"
                                    </div>
                                );
                            }

                            return (
                                <>
                                    {filteredArtists.length > 0 && (
                            <div>
                                <h3 className="text-xl font-black text-gray-900 mb-8 uppercase tracking-wider flex items-center gap-3">
                                    <span className="w-10 h-1.5 bg-[#1F7A54] rounded-full"></span>
                                    Nghệ sĩ nổi bật
                                </h3>
                                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6">
                                    {filteredArtists.map((artist) => (
                                        <Link
                                            key={artist._id}
                                            to={`/artists/${artist._id}`}
                                            className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm hover:shadow-xl hover:border-[#1F7A54]/30 cursor-pointer transition-all duration-300 flex flex-col items-center group hover:-translate-y-1"
                                        >
                                            <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full overflow-hidden mb-5 border-4 border-gray-50 group-hover:border-emerald-100 transition-colors relative">
                                                {artist.imageUrl || artist.avatar ? (
                                                    <img src={artist.imageUrl || artist.avatar} alt={artist.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                                                ) : (
                                                    <div className="w-full h-full flex items-center justify-center bg-gray-100">
                                                        <User className="w-12 h-12 text-gray-400" />
                                                    </div>
                                                )}
                                            </div>
                                            <h4 className="font-bold text-gray-900 group-hover:text-[#1F7A54] transition-colors text-center line-clamp-1 w-full text-base">{artist.name}</h4>
                                            <p className="text-sm text-gray-500 font-medium mt-1.5">{artist.followerCount || 0} người theo dõi</p>
                                        </Link>
                                    ))}
                                </div>
                            </div>
                        )}

                        {filteredOrganizers.length > 0 && (
                            <div>
                                <h3 className="text-xl font-black text-gray-900 mb-8 uppercase tracking-wider flex items-center gap-3">
                                    <span className="w-10 h-1.5 bg-[#1F7A54] rounded-full"></span>
                                    Ban tổ chức uy tín
                                </h3>
                                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6">
                                    {filteredOrganizers.map((org) => (
                                        <Link
                                            key={org._id}
                                            to={`/organizers/${org._id}`}
                                            className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm hover:shadow-xl hover:border-[#1F7A54]/30 cursor-pointer transition-all duration-300 flex flex-col items-center group hover:-translate-y-1"
                                        >
                                            <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full overflow-hidden mb-5 border-4 border-gray-50 group-hover:border-emerald-100 transition-colors relative">
                                                {org.logoUrl || org.logo ? (
                                                    <img src={org.logoUrl || org.logo} alt={org.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                                                ) : (
                                                    <div className="w-full h-full flex items-center justify-center bg-gray-100 text-gray-500 text-2xl font-black">
                                                        <Building2 className="w-10 h-10 text-gray-300" />
                                                    </div>
                                                )}
                                                <div className="absolute bottom-0 right-0 w-8 h-8 bg-[#1F7A54] rounded-full flex items-center justify-center border-[3px] border-white shadow-sm">
                                                    <Check className="w-4 h-4 text-white" />
                                                </div>
                                            </div>
                                            <h4 className="font-bold text-gray-900 group-hover:text-[#1F7A54] transition-colors text-center line-clamp-1 w-full text-base">{org.name}</h4>
                                            <p className="text-sm text-gray-500 font-medium mt-1.5">{org.followerCount || 0} người theo dõi</p>
                                            <p className="text-sm text-gray-400 font-medium mt-0.5">{org.eventCount || 0} sự kiện</p>
                                        </Link>
                                    ))}
                                </div>
                            </div>
                        )}
                        </>
                    );
                })()}
                    </div>
                )}
            </main>
            <Footer />
        </div>
    );
};

export default ArtistsOrganizersPage;
