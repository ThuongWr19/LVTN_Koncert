import { useState, useEffect } from "react";
import { Star, MessageSquare, ChevronDown, Send } from "lucide-react";
import toast from "react-hot-toast";
import publicService from "../../../services/publicService";
import userServices from "../../../services/userServices";
import { useSelector } from "react-redux";
import { DEFAULT_AVATAR } from "../../../utils/constants";

const EventReviews = ({ eventId, endDate }) => {
    const { isAuthenticated } = useSelector((state) => state.auth);
    const [reviews, setReviews] = useState([]);
    const [stats, setStats] = useState({ averageRating: 0, totalReviews: 0 });
    const [pagination, setPagination] = useState({ page: 1, totalPages: 1 });
    const [loading, setLoading] = useState(true);

    const [userRating, setUserRating] = useState(5);
    const [userComment, setUserComment] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    
    const [canReview, setCanReview] = useState(false);
    const [reviewReason, setReviewReason] = useState("");

    const isEventCompleted = new Date(endDate) < new Date();

    const fetchReviews = async (page = 1) => {
        try {
            setLoading(true);
            const res = await publicService.getEventReviews(eventId, { page, limit: 5 });
            if (res.data?.success) {
                if (page === 1) {
                    setReviews(res.data.data.reviews);
                } else {
                    setReviews((prev) => [...prev, ...res.data.data.reviews]);
                }
                setStats(res.data.data.stats);
                setPagination(res.data.data.pagination);
            }
        } catch (error) {
            console.error("Lỗi tải bình luận:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (eventId) {
            fetchReviews(1);
            if (isAuthenticated) {
                userServices.getMyEventReview(eventId).then(res => {
                    if (res.data?.success) {
                        setCanReview(res.data.canReview);
                        setReviewReason(res.data.reason);
                        if (res.data.data) {
                            setUserRating(res.data.data.rating);
                            setUserComment(res.data.data.comment);
                            setIsEditing(true);
                        }
                    }
                }).catch(err => console.error("Lỗi lấy đánh giá cá nhân:", err));
            }
        }
    }, [eventId, isAuthenticated]);

    const handleLoadMore = () => {
        if (pagination.page < pagination.totalPages) {
            fetchReviews(pagination.page + 1);
        }
    };

    const handleSubmitReview = async (e) => {
        e.preventDefault();
        if (!isAuthenticated) {
            toast.error("Vui lòng đăng nhập để đánh giá.");
            return;
        }
        if (!userComment.trim()) {
            toast.error("Vui lòng nhập nội dung đánh giá.");
            return;
        }

        setIsSubmitting(true);
        try {
            const res = await userServices.addEventReview(eventId, { rating: userRating, comment: userComment });
            if (res.data?.success) {
                toast.success(res.data.message);
                setIsEditing(true);
                fetchReviews(1);
            }
        } catch (error) {
            toast.error(error.response?.data?.message || "Lỗi khi gửi đánh giá.");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <section className="bg-white rounded-3xl p-8 md:p-10 border border-gray-100 shadow-sm mt-8">
            <h2 className="text-2xl font-black text-gray-900 mb-6 flex items-center gap-3">
                <span className="w-10 h-10 rounded-full bg-emerald-50 flex items-center justify-center">
                    <MessageSquare className="w-5 h-5 text-[#1F7A54]" />
                </span>
                Đánh giá & Bình luận
            </h2>

            {/* Stats Header */}
            <div className="flex items-center gap-6 mb-8 bg-gray-50 p-6 rounded-2xl border border-gray-100">
                <div className="text-center">
                    <div className="text-5xl font-black text-gray-900">{stats.averageRating}</div>
                    <div className="flex gap-1 justify-center mt-2 text-yellow-400">
                        {[1, 2, 3, 4, 5].map((star) => (
                            <Star key={star} className={`w-4 h-4 ${star <= Math.round(stats.averageRating) ? "fill-yellow-400" : "fill-gray-200 text-gray-200"}`} />
                        ))}
                    </div>
                    <div className="text-sm text-gray-500 font-medium mt-1">{stats.totalReviews} đánh giá</div>
                </div>
                
                <div className="flex-1 space-y-2">
                    <p className="text-gray-600 font-medium text-sm leading-relaxed">
                        Chỉ những người hâm mộ đã trải nghiệm sự kiện mới có thể để lại những đánh giá chân thực nhất.
                    </p>
                </div>
            </div>

            {canReview ? (
                <div className="mb-10 bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
                    <h3 className="text-lg font-bold text-gray-900 mb-4">Để lại đánh giá của bạn</h3>
                    <form onSubmit={handleSubmitReview}>
                        <div className="flex gap-2 mb-4">
                            {[1, 2, 3, 4, 5].map((star) => (
                                <button
                                    type="button"
                                    key={star}
                                    onClick={() => setUserRating(star)}
                                    className="focus:outline-none transition-transform hover:scale-110"
                                >
                                    <Star className={`w-8 h-8 ${star <= userRating ? "fill-yellow-400 text-yellow-400" : "fill-gray-100 text-gray-300"}`} />
                                </button>
                            ))}
                        </div>
                        <div className="relative">
                            <textarea
                                value={userComment}
                                onChange={(e) => setUserComment(e.target.value)}
                                placeholder="Chia sẻ trải nghiệm của bạn về sự kiện này..."
                                className="w-full border border-gray-200 rounded-xl p-4 min-h-[120px] focus:outline-none focus:ring-2 focus:ring-[#1F7A54]/20 focus:border-[#1F7A54] resize-none text-sm transition-all"
                            />
                            <button
                                type="submit"
                                disabled={isSubmitting}
                                className="absolute bottom-4 right-4 bg-[#1F7A54] text-white px-5 py-2 rounded-lg font-bold text-sm flex items-center gap-2 hover:bg-[#155A3E] transition-colors disabled:opacity-50"
                            >
                                {isSubmitting ? "Đang xử lý..." : isEditing ? "Cập nhật đánh giá" : "Gửi đánh giá"} <Send className="w-4 h-4" />
                            </button>
                        </div>
                    </form>
                </div>
            ) : (
                isAuthenticated && (
                    <div className="mb-10 bg-gray-50 border border-gray-200 border-dashed rounded-2xl p-6 text-center">
                        <p className="text-gray-500 font-medium">{reviewReason || "Bạn không thể đánh giá sự kiện này."}</p>
                    </div>
                )
            )}
            
            {!isAuthenticated && (
                <div className="mb-10 bg-gray-50 border border-gray-200 border-dashed rounded-2xl p-6 text-center">
                    <p className="text-gray-500 font-medium">Vui lòng đăng nhập và mua vé để có thể đánh giá sự kiện.</p>
                </div>
            )}

            <div className="flex items-center justify-between mb-8">
                <h3 className="text-xl font-black text-gray-900">Đánh giá từ người tham dự</h3>
            </div>
            
            <div className="space-y-6">
                {reviews.length === 0 && !loading && (
                    <div className="text-center py-8 text-gray-500">Chưa có bình luận nào cho sự kiện này.</div>
                )}
                
                {reviews.map((review) => (
                    <div key={review._id} className="border-b border-gray-100 pb-6 last:border-0 last:pb-0">
                        <div className="flex items-start justify-between mb-2">
                            <div className="flex items-center gap-3">
                                <img 
                                    src={review.userId?.avatarUrl || DEFAULT_AVATAR} 
                                    alt={review.userId?.full_name} 
                                    className="w-10 h-10 rounded-full object-cover border border-gray-200"
                                />
                                <div>
                                    <h4 className="font-bold text-gray-900 text-sm">{review.userId?.full_name || "Người dùng ẩn danh"}</h4>
                                    <span className="text-xs text-gray-400">{new Date(review.createdAt).toLocaleDateString("vi-VN")}</span>
                                </div>
                            </div>
                            <div className="flex gap-1 text-yellow-400">
                                {[...Array(review.rating)].map((_, i) => (
                                    <Star key={i} className="w-3.5 h-3.5 fill-yellow-400" />
                                ))}
                            </div>
                        </div>
                        <p className="text-gray-600 text-sm mt-3 leading-relaxed">{review.comment}</p>
                    </div>
                ))}
            </div>

            {/* Load More */}
            {pagination.page < pagination.totalPages && (
                <div className="mt-8 text-center">
                    <button
                        onClick={handleLoadMore}
                        disabled={loading}
                        className="inline-flex items-center gap-2 text-sm font-bold text-[#1F7A54] bg-emerald-50 hover:bg-emerald-100 px-6 py-2.5 rounded-full transition-colors"
                    >
                        {loading ? "Đang tải..." : "Xem thêm bình luận"} <ChevronDown className="w-4 h-4" />
                    </button>
                </div>
            )}
        </section>
    );
};

export default EventReviews;
