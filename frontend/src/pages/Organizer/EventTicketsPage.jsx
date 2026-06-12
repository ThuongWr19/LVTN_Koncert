import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
    Plus, Edit2, Trash2, ArrowLeft, Loader2, Save, X, Ticket, 
    Settings, Tag, Users, Calendar, AlertCircle
} from 'lucide-react';
import toast from 'react-hot-toast';
import eventService from '../../services/eventService';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import { SeatingEditor } from 'seatmap-creator';
import Select from '../../components/common/Select';

const EventTicketsPage =() => {
    const {id:eventId} = useParams();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [event, setEvent] = useState(null);
    const [ticketTypes, setTicketTypes] = useState([]);
    const [venueLayout, setVenueLayout] = useState(null);
    const [sectionMappings, setSectionMappings] = useState({});
    const [savingMapping, setSavingMapping] = useState(false);
    const [showModal, setShowModal] = useState(false);
    const [editingTicket, setEditingTicket] = useState(null);
    const [formData, setFormData] = useState({
        name: '',
        description: '',
        price: '',
        quantity: '',
        minPerOrder: 1,
        maxPerOrder: 10,
        saleStart: '',
        saleEnd: '',
    });

    useEffect(() => {
        fetchEventData();
    }, [eventId]);

    const fetchEventData = async () => {
        try {
            setLoading(true);
            const res= await eventService.getEventById(eventId);
            if(res.data?.success) {
                const eventData = res.data.data.event || res.data.data;
                setEvent(eventData);
                setTicketTypes(res.data.data.ticketTypes|| []);

                if(eventData.venue?.seatingLayout){
                    setVenueLayout(eventData.venue.seatingLayout);
                }else if (eventData.venueId?.seatingLayout){
                    setVenueLayout(eventData.venueId.seatingLayout);
                }

                if (res.data.data.sections) {
                    const mappings = {};
                    res.data.data.sections.forEach(s => {
                        mappings[s.name] = s.ticketTypeId;
                    });
                    setSectionMappings(mappings);
                }
            }
        }catch (error) {
            toast.error("Không thể tải thông tin sự kiện");
        } finally {
            setLoading(false);
        }
    }

    const handleOpenModal = (ticket = null) => {
        if(ticket) {
            setEditingTicket(ticket);
            setFormData({
                name:ticket.name,
                description: ticket.description || '',
                price: ticket.price,
                quantity: ticket.quantity,
                minPerOrder: ticket.minPerOrder || 1,
                maxPerOrder: ticket.maxPerOrder || 10,
                saleStart: ticket.saleStart ? new Date(ticket.saleStart).toISOString().slice(0, 16) : '',
                saleEnd: ticket.saleEnd ? new Date(ticket.saleEnd).toISOString().slice(0, 16) : '',
            });
        }else {
            setEditingTicket(null);
            setFormData({
                name: '',
                description: '',
                price: '',
                quantity: '',
                minPerOrder: 1,
                maxPerOrder: 10,
                saleStart: event?.startDate ? new Date(new Date(event.startDate).getTime() - 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16) : '',
                saleEnd: event?.startDate ? new Date(event.startDate).toISOString().slice(0, 16) : '',
            });
        }
        setShowModal(true);
    }

    const handleCloseModal = () => {
        setShowModal(false);
        setEditingTicket(null);
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

     const handleMappingChange = (sectionName, ticketId) => {
        setSectionMappings(prev => ({
            ...prev,
            [sectionName]: ticketId
        }));
    };

    const handleSaveMapping = async () => {
        try {
            setSavingMapping(true);
            const layoutSections = venueLayout?.sections || [];
            
            const mappingsPayload = layoutSections
                .filter(sec => sec.type !== 'label')
                .map(sec => ( 
                     {
                    sectionName: sec.name,
                    ticketTypeId: sectionMappings[sec.name] || null,
                    capacity: sec.seats?.length || 0,
                    color: sec.color || "#cccccc"
                }))
                .filter(m => m.ticketTypeId); // Chỉ lưu các khu vực đã được gán vé
            
            if (mappingsPayload.length === 0) {
                return toast.error("Vui lòng gán ít nhất 1 khu vực vào hạng vé");
            }

            await eventService.mapTicketsToSections(eventId, mappingsPayload);
            toast.success("Lưu cấu hình bản đồ vé thành công!");
        } catch (error) {
            toast.error(error.response?.data?.message || "Lỗi lưu cấu hình");
        } finally {
            setSavingMapping(false);
        }
    };

    const handleSaveTicket = async (e) => {
        e.preventDefault();
        if(!formData.name || !formData.price || !formData.quantity || !formData.saleStart || !formData.saleEnd){
            return toast.error("Vui lòng điền đầy đủ thông tin bắt buộc");
        }
        try {
            setSaving(true);
            const payload = {
                ...formData,
                price: Number(formData.price),
                quantity: Number(formData.quantity),
                minPerOrder: Number(formData.minPerOrder),
                maxPerOrder: Number(formData.maxPerOrder),
            };
            if (editingTicket) {
                await eventService.updateTicketType(eventId, editingTicket._id, payload);
                toast.success("Cập nhật hạng vé thành công");
            } else {
                await eventService.createTicketType(eventId, payload);
                toast.success("Tạo hạng vé mới thành công");
            }
            handleCloseModal();
            fetchEventData();
        }catch (error) {
            toast.error(error.response?.data?.message || "Lỗi khi lưu hạng vé");
        } finally {
            setSaving(false);
        }
    };

    const handleDeleteTicket = async (ticketId) => {
        if (!window.confirm("Bạn có chắc chắn muốn xoá hạng vé này không?")) return;
        
        try {
            await eventService.deleteTicketType(eventId, ticketId);
            toast.success("Đã xoá hạng vé");
            fetchEventData();
        } catch (error) {
            toast.error(error.response?.data?.message || "Không thể xoá hạng vé");
        }
    };

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
                <Loader2 className="w-8 h-8 animate-spin text-[#2EB87E]" />
                <p className="text-gray-500 font-medium">Đang tải dữ liệu vé...</p>
            </div>
        );
    }
    return (
        <div className="p-6 max-w-6xl mx-auto pb-24">
            <button onClick={() => navigate('/organizer/events')}
                    className="flex items-center gap-2 text-gray-500 hover:text-gray-900 mb-6 transition-colors"
            >
                <ArrowLeft className="w-4 h-4"/>
                Quay lại danh sách sự kiện
            </button>
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
                <div>
                    <h1 className="text-3xl font-black text-gray-900">Quản lý hạng vé</h1>
                    <p className="text-gray-500 mt-1">
                        Sự kiện: <span className="font-semibold text-gray-800">{event?.name}</span>
                    </p>
                </div>

                <Button
                    onClick={() => handleOpenModal()}
                    className="w-fit! px-4 py-2 mt-0 bg-[#2EB87E] hover:bg-[#259767] text-white rounded-lg flex items-center justify-center gap-2 shadow-sm font-medium"
                >
                    <Plus className="w-4 h-4" />
                    Tạo hạng vé mới
                </Button>
            </div>

            {venueLayout && venueLayout.sections && venueLayout.sections.length > 0 && ticketTypes.length > 0 && (
                <div className="bg-white border border-gray-200 rounded-2xl shadow-sm mb-8 overflow-hidden">
                    <div className="p-6 border-b border-gray-100 flex items-center justify-between bg-blue-50/30">
                        <div>
                            <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                                <AlertCircle className="w-5 h-5 text-blue-600" />
                                Gán Hạng Vé Vào Sơ Đồ Rạp
                            </h2>
                            <p className="text-sm text-gray-500 mt-1">
                                Địa điểm này có sơ đồ ghế rạp. Vui lòng chọn Hạng Vé tương ứng cho từng khu vực (Section) trên bản đồ.
                            </p>
                        </div>
                        <Button 
                            onClick={handleSaveMapping}
                            disabled={savingMapping}
                            className="w-fit! px-4 py-2 mt-0 bg-blue-600 hover:bg-blue-700 text-white rounded-lg flex items-center justify-center shadow-sm font-medium"
                        >
                            {savingMapping ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Save className="w-4 h-4 mr-2" />}
                            Lưu cấu hình Sơ đồ
                        </Button>
                    </div>
                   <div className="p-6 flex flex-col gap-8">
                        <div>
                            <h3 className="text-base font-semibold text-gray-900 mb-3 flex items-center gap-2">
                                Bản đồ rạp (Bản xem trước)
                            </h3>
                            <div className="relative w-full h-[500px] bg-gray-50 border border-gray-200 rounded-xl overflow-hidden shadow-inner">
                                <div className="absolute inset-0 z-10 cursor-not-allowed" title="Chỉ xem"></div>
                                <div className="w-full h-full opacity-90 pointer-events-none">
                                    <SeatingEditor 
                                        initialLayout={venueLayout} 
                                        hideToolbar={true}
                                        backgroundColor="transparent"
                                    />
                                </div>
                            </div>
                        </div>

                        <div>
                            <h3 className="text-base font-semibold text-gray-900 mb-3 flex items-center gap-2">
                                Thiết lập vé cho các khu vực
                            </h3>
                            <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
                                <table className="w-full text-left text-sm">
                                    <thead className="bg-gray-50 text-gray-500 font-medium border-b border-gray-100">
                                        <tr>
                                            <th className="px-4 py-3">Khu vực</th>
                                            <th className="px-4 py-3">Ghế</th>
                                            <th className="px-4 py-3 w-[60%]">Hạng vé áp dụng</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100">
                                        {venueLayout.sections.filter(s => s.type !== 'label').map((section, idx) => (
                                            <tr key={idx} className="hover:bg-gray-50/50 transition-colors">
                                                <td className="px-4 py-3">
                                                    <div className="font-bold text-gray-900 mb-1">{section.name}</div>
                                                    <div className="flex items-center gap-1.5">
                                                        <div className="w-3 h-3 rounded-sm border border-gray-200 shadow-sm" style={{ backgroundColor: section.color }}></div>
                                                        <span className="text-gray-400 text-[10px] uppercase font-mono">{section.color}</span>
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3 font-medium text-gray-600">{section.seats?.length || 0}</td>
                                                <td className="px-4 py-3">
                                                    <select 
                                                        className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg outline-none focus:border-blue-500 focus:bg-white transition-all font-medium text-gray-700 text-sm"
                                                        value={sectionMappings[section.name] || ""}
                                                        onChange={(e) => handleMappingChange(section.name, e.target.value)}
                                                    >
                                                        <option value="">-- Bỏ trống --</option>
                                                        {ticketTypes.map(t => (
                                                            <option key={t._id} value={t._id}>{t.name} - {t.price.toLocaleString()} ₫</option>
                                                        ))}
                                                    </select>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {venueLayout && ticketTypes.length === 0 && (
                <div className="bg-blue-50 border border-blue-200 text-blue-800 p-4 rounded-xl mb-8 flex gap-3">
                    <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                    <div>
                        <h4 className="font-semibold">Địa điểm này có cấu hình sơ đồ ghế rạp!</h4>
                        <p className="text-sm mt-1 opacity-90">
                            Vui lòng tạo ít nhất 1 hạng vé bên dưới, sau đó bạn sẽ có thể gán vé vào sơ đồ ghế rạp.
                        </p>
                    </div>
                </div>
            )}

            <div className="grid grid-cols-1 gap-6">
                {ticketTypes.length === 0 ? (
                    <div className="bg-white border border-gray-200 rounded-2xl p-12 text-center flex flex-col items-center">
                        <div className="w-16 h-16 bg-[#2EB87E]/10 rounded-full flex items-center justify-center mb-4">
                            <Ticket className="w-8 h-8 text-[#2EB87E]" />
                        </div>
                        <h3 className="text-xl font-bold text-gray-900 mb-2">Chưa có hạng vé nào</h3>
                        <p className="text-gray-500 max-w-md mb-6">
                            Bạn cần tạo ít nhất một hạng vé để có thể xuất bản sự kiện này và bắt đầu bán vé.
                        </p>
                    </div>
                ): (
                    ticketTypes.map((ticket) => (
                        <div key={ticket._id} className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow group flex flex-col md:flex-row gap-6">
                            <div className="flex-1">
                                <div className="flex items-start justify-between">
                                    <div>
                                        <div className="flex items-center gap-2 mb-2">
                                            <h3 className="text-xl font-bold text-gray-900">{ticket.name}</h3>
                                            {ticket.isEarlyBird && (
                                                <span className="px-2 py-0.5 bg-amber-100 text-amber-700 text-xs font-bold rounded-full">
                                                    Early Bird
                                                </span>
                                            )}
                                        </div>
                                        <p className="text-gray-500 text-sm">{ticket.description || "Không có mô tả"}</p>
                                    </div>
                                    <div className="text-right">
                                        <div className="text-2xl font-black text-[#1F7A54]">
                                            {ticket.price === 0 ? "Miễn phí" : ticket.price.toLocaleString() + " ₫"}
                                        </div>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6 pt-6 border-t border-gray-100">
                                    <div>
                                        <div className="text-xs text-gray-500 flex items-center gap-1.5 mb-1"><Users className="w-3.5 h-3.5"/> Tổng số lượng</div>
                                        <div className="font-semibold text-gray-900">{ticket.quantity.toLocaleString()} vé</div>
                                    </div>
                                    <div>
                                        <div className="text-xs text-gray-500 flex items-center gap-1.5 mb-1"><Tag className="w-3.5 h-3.5"/> Giới hạn mua</div>
                                        <div className="font-semibold text-gray-900">
                                            {ticket.maxPerOrder 
                                                ? `${ticket.minPerOrder || 3} - ${ticket.maxPerOrder} vé/đơn` 
                                                : `Tối thiểu ${ticket.minPerOrder || 3} vé/đơn`
                                            }
                                        </div>
                                    </div>
                                    <div className="col-span-2">
                                        <div className="text-xs text-gray-500 flex items-center gap-1.5 mb-1"><Calendar className="w-3.5 h-3.5"/> Thời gian bán</div>
                                        <div className="font-semibold text-gray-900 text-sm">
                                            {new Date(ticket.saleStart).toLocaleString('vi-VN')} <br/>
                                            <span className="text-gray-400 font-normal">đến</span> {new Date(ticket.saleEnd).toLocaleString('vi-VN')}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="flex md:flex-col gap-3 justify-center border-t md:border-t-0 md:border-l border-gray-100 pt-4 md:pt-0 md:pl-6 min-w-[120px]">
                                <button 
                                    onClick={() => handleOpenModal(ticket)}
                                    className="py-2.5 px-4 bg-gray-50 hover:bg-gray-100 text-gray-700 font-medium rounded-xl transition-colors flex items-center justify-center gap-2 text-sm"
                                >
                                    <Edit2 className="w-4 h-4" /> Sửa
                                </button>
                                <button 
                                    onClick={() => handleDeleteTicket(ticket._id)}
                                    className="py-2.5 px-4 bg-red-50 hover:bg-red-100 text-red-600 font-medium rounded-xl transition-colors flex items-center justify-center gap-2 text-sm"
                                >
                                    <Trash2 className="w-4 h-4" /> Xoá
                                </button>
                            </div>
                        </div>
                    ))
                )}
            </div>

            {showModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/40 backdrop-blur-sm">
                    <div className="bg-white rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
                        <div className="flex justify-between items-center p-6 border-b border-gray-100">
                            <h2 className="text-xl font-bold text-gray-900">
                                {editingTicket ? "Chỉnh sửa hạng vé" : "Tạo hạng vé mới"}
                            </h2>
                            <button onClick={handleCloseModal} className="p-2 bg-gray-100 hover:bg-gray-200 rounded-full text-gray-500 transition-colors">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        
                        <div className="p-6 overflow-y-auto">
                            <form id="ticket-form" onSubmit={handleSaveTicket} className="space-y-6">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                    <div className="md:col-span-2">
                                        <Input
                                            label="Tên hạng vé *"
                                            name="name"
                                            value={formData.name}
                                            onChange={handleChange}
                                            placeholder="VD: VIP, Standard, Early Bird..."
                                            required
                                        />
                                    </div>
                                    <div className="md:col-span-2">
                                        <label className="block text-xs font-bold text-gray-700 mb-1.5">Mô tả (Tuỳ chọn)</label>
                                        <textarea
                                            name="description"
                                            value={formData.description}
                                            onChange={handleChange}
                                            rows="2"
                                            className="w-full px-4 py-3 bg-gray-50/50 border border-gray-200 rounded-xl outline-none text-sm focus:border-[#1F7A54] transition-colors"
                                            placeholder="Đặc quyền của vé này là gì?"
                                        ></textarea>
                                    </div>
                                    
                                    <div>
                                        <Input
                                            label="Giá vé (VNĐ) *"
                                            type="number"
                                            name="price"
                                            value={formData.price}
                                            onChange={handleChange}
                                            placeholder="Nhập 0 nếu miễn phí"
                                            min="0"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <Input
                                            label="Số lượng vé *"
                                            type="number"
                                            name="quantity"
                                            value={formData.quantity}
                                            onChange={handleChange}
                                            placeholder="Tổng số vé bán ra"
                                            min="1"
                                            required
                                        />
                                    </div>

                                    <div>
                                        <Input
                                            label="Thời gian mở bán *"
                                            type="datetime-local"
                                            name="saleStart"
                                            value={formData.saleStart}
                                            onChange={handleChange}
                                            required
                                        />
                                    </div>
                                    <div>
                                        <Input
                                            label="Thời gian kết thúc bán *"
                                            type="datetime-local"
                                            name="saleEnd"
                                            value={formData.saleEnd}
                                            onChange={handleChange}
                                            required
                                        />
                                    </div>

                                    <div>
                                        <Input
                                            label="Mua tối thiểu (vé/đơn)"
                                            type="number"
                                            name="minPerOrder"
                                            value={formData.minPerOrder}
                                            onChange={handleChange}
                                            min="1"
                                        />
                                    </div>
                                    <div>
                                        <Input
                                            label="Mua tối đa (vé/đơn)"
                                            type="number"
                                            name="maxPerOrder"
                                            value={formData.maxPerOrder}
                                            onChange={handleChange}
                                            min="1"
                                        />
                                    </div>
                                </div>
                            </form>
                        </div>
                        
                        <div className="p-6 border-t border-gray-100 flex justify-end gap-3 bg-gray-50/50">
                            <Button type="button" onClick={handleCloseModal} className="mt-0 bg-[#2EB87E] hover:bg-[#259767] text-white">
                                Hủy
                            </Button>
                            <Button form="ticket-form" type="submit" disabled={saving} className="mt-0 bg-[#2EB87E] hover:bg-[#259767] text-white">
                                {saving ? "Đang lưu..." : "Lưu hạng vé"}
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </div>
        
    )
};
export default EventTicketsPage;