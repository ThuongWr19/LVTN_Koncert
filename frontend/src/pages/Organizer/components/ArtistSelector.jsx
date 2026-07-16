import { useState, useMemo, useRef } from "react";
import { Search, X, User, PlusCircle, CheckCircle2, Image as ImageIcon } from "lucide-react";
import { useArtist } from "../hooks/useArtists";
import { useDebounce } from "../../../hooks/useDebounce";
import toast from "react-hot-toast";
import artistService from "../../../services/artistService";
import LoadingSpinner from "../../../components/common/LoadingSpinner";
import AddArtistModal from "./AddArtistModal";

const ArtistSelector = ({ selectedArtists = [], onChange }) => {
    const { artists, loading, error } = useArtist();

    const combinedArtist = useMemo(() => {
        return [...(Array.isArray(artists) ? artists : [])];
    }, [artists]);

    const [searchTerm, setSearchTerm] = useState("");
    const debouncedSearchTerm = useDebounce(searchTerm, 300);
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);

    const filteredArtists = useMemo(() => {
        if (!debouncedSearchTerm) return combinedArtist;
        return combinedArtist.filter((artist) => artist.name.toLowerCase().includes(debouncedSearchTerm.toLowerCase()));
    }, [combinedArtist, debouncedSearchTerm]);

    const handleToggle = (artist) => {
        const isSelected = selectedArtists.some((a) => (a._id || a) === artist._id);
        if (isSelected) onChange(selectedArtists.filter((a) => a._id !== artist._id));
        else {
            onChange([
                ...selectedArtists,
                { _id: artist._id, name: artist.name, imageUrl: artist.imageUrl || artist.avatar },
            ]);
        }
    };

    const handleRemove = (artistId, e) => {
        e.stopPropagation();
        onChange(selectedArtists.filter((a) => (a._id || a.name) !== artistId));
    };

    if (error) {
        return <div className="p-4 text-sm text-red-600 bg-red-50 rounded-xl border border-red-100">{error}</div>;
    }

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap gap-4">
                {selectedArtists.map((artist, idx) => {
                    const artistId = artist._id || artist.name || `new-${idx}`;
                    const fullArtist = combinedArtist.find((a) => a._id === artistId) || artist;
                    const artistImg = fullArtist.imageUrl || fullArtist.avatar;

                    return (
                        <div
                            key={`selected-${artistId}`}
                            className="flex items-center gap-1.5 px-3 py-1.5 bg-[#2EB87E]/10 border border-[#2EB87E]/20 rounded-lg text-sm font-medium text-[#1F7A54] transition-all"
                        >
                            {artistImg ? (
                                <img
                                    src={artistImg}
                                    alt={fullArtist.name}
                                    className="w-5 h-5 rounded-full object-cover"
                                />
                            ) : (
                                <div className="w-5 h-5 rounded-full bg-[#2EB87E]/20 flex items-center justify-center">
                                    <User className="w-3 h-3 text-[#1F7A54]" />
                                </div>
                            )}
                            <span>{fullArtist.name || "Đang tải..."}</span>
                            <button
                                type="button"
                                onClick={(e) => handleRemove(artistId, e)}
                                className="p-0.5 hover:bg-[#2EB87E]/20 rounded-md transition-colors"
                            >
                                <X className="w-3.5 h-3.5" />
                            </button>
                        </div>
                    );
                })}
            </div>

            <div className="relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === "Enter") e.preventDefault();
                    }}
                    placeholder="Tìm kiếm hoặc nhập tên nghệ sĩ mới..."
                    className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-[#2EB87E]/20 focus:border-[#2EB87E] text-sm transition-all"
                />
            </div>

            <div className="bg-white border border-gray-100 rounded-xl p-2 max-h-64 overflow-y-auto shadow-inner">
                {loading ? (
                    <LoadingSpinner />
                ) : filteredArtists.length === 0 && searchTerm ? (
                    <div className="flex flex-col items-center justify-center py-6 text-center space-y-3">
                        <p className="text-sm text-gray-500">
                            Hệ thống chưa có nghệ sĩ <strong>{searchTerm}</strong>
                        </p>
                        <button
                            type="button"
                            onClick={() => setIsAddModalOpen(true)}
                            className="flex items-center gap-2 px-4 py-2 bg-[#2EB87E]/10 text-[#1F7A54] hover:bg-[#2EB87E]/20 font-semibold text-sm rounded-lg transition-colors border border-[#2EB87E]/20"
                        >
                            <PlusCircle className="w-4 h-4" />
                            Gửi yêu cầu thêm mới
                        </button>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                        {filteredArtists.map((artist) => {
                            const isSelected = selectedArtists.some((a) => a._id === artist._id);
                            const avatarSrc = artist.imageUrl || artist.avatar;

                            return (
                                <div
                                    key={artist._id}
                                    onClick={() => handleToggle(artist)}
                                    className={`relative flex items-center gap-3 p-3 rounded-xl cursor-pointer transition-all border ${isSelected ? "border-[#2EB87E] bg-[#2EB87E]/5" : "border-transparent hover:bg-gray-50 hover:border-gray-200"}`}
                                >
                                    <div className="relative shrink-0">
                                        {avatarSrc ? (
                                            <img
                                                src={avatarSrc}
                                                alt={artist.name}
                                                className="w-10 h-10 rounded-full object-cover"
                                            />
                                        ) : (
                                            <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center border border-gray-200">
                                                <User className="w-5 h-5 text-gray-400" />
                                            </div>
                                        )}
                                        {isSelected && (
                                            <div className="absolute -bottom-1 -right-1 bg-white rounded-full">
                                                <CheckCircle2 className="w-4 h-4 text-[#2EB87E] fill-white" />
                                            </div>
                                        )}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p
                                            className={`text-sm font-semibold truncate ${isSelected ? "text-[#1F7A54]" : "text-gray-700"}`}
                                        >
                                            {artist.name}
                                        </p>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            <AddArtistModal 
                isOpen={isAddModalOpen} 
                onClose={() => setIsAddModalOpen(false)} 
                initialName={searchTerm}
                onSuccess={(newArtist) => {
                    onChange([...selectedArtists, newArtist]);
                    setSearchTerm("");
                }}
            />
        </div>
    );
};

export default ArtistSelector;
