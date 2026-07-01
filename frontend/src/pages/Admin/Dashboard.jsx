import { useState, useEffect } from "react";
import { Users, CheckSquare, Clock, XCircle, FileText } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { adminService } from "../../services/adminService";
import artistService from "../../services/artistService";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { formatDate } from "../../utils/formatters";

const DashboardPage = () => {
	const navigate = useNavigate();
	const [stats, setStats] = useState({
		users: { total: 0, clients: 0, organizers: 0 },
		events: { pending: 0, active: 0, suspended: 0 },
		organizerRequests: 0,
		organizerRequests: 0,
		recentPendingTasks: [],
	});

	useEffect(() => {
		const fetchStats = async () => {
			try {
				const response = await adminService.getDashboardStats();
				if (response?.success && response.data) {
					const data = response.data;

					let pendingTasks = [];
					try {
						const eventsRes = await adminService.getEvents({ status: "pending", limit: 3 });
						if (eventsRes?.success && eventsRes.data?.events) {
							pendingTasks.push(...eventsRes.data.events.map((event) => ({
                                type: "event",
								id: event._id,
								name: event.name,
								requester: event.orgId?.name || "N/A",
								date: event.createdAt ? new Date(event.createdAt).toISOString().split("T")[0] : "N/A",
                                link: "/admin/events"
							})));
						}
                        
                        const artistsRes = await artistService.getArtistRequests({ status: "pending", limit: 3 });
                        if (artistsRes?.success && artistsRes.data?.requests) {
                            pendingTasks.push(...artistsRes.data.requests.map((artist) => ({
                                type: "artist",
                                id: artist._id,
                                name: artist.name,
                                requester: artist.requestedBy?.name || "N/A",
                                date: artist.createdAt ? new Date(artist.createdAt).toISOString().split("T")[0] : "N/A",
                                link: "/admin/artists"
                            })));
                        }
                        
                        const orgRes = await adminService.getOrganizerRequests();
                        if (orgRes?.success && orgRes.data) {
                            pendingTasks.push(...orgRes.data.filter(org => org.status === 'pending').slice(0,3).map(org => ({
                                type: "organizer",
                                id: org._id,
                                name: org.orgName,
                                requester: "Đăng ký mới",
                                date: org.createdAt ? new Date(org.createdAt).toISOString().split("T")[0] : "N/A",
                                link: "/admin/organizers"
                            })));
                        }
					} catch (e) {
						console.warn("Failed to fetch pending tasks list", e);
					}

                    pendingTasks.sort((a,b) => new Date(b.date) - new Date(a.date));

					setStats({
						users: {
							total: data.users?.total || 0,
							clients: data.users?.customers || 0,
							organizers: data.users?.organizers || 0,
						},
						events: {
							pending: data.events?.pending || 0,
							active: data.events?.published || 0,
							suspended: data.events?.locked || 0,
						},
						organizerRequests: data.organizations?.pendingRequests || 0,
						organizerRequests: data.organizations?.pendingRequests || 0,
						recentPendingTasks: pendingTasks.slice(0, 5),
					});
				} else {
					throw new Error("No data");
				}
			} catch (error) {
				console.warn("Failed to fetch real stats, setting to zero", error);
				setStats({
					users: { total: 0, clients: 0, organizers: 0 },
					events: { pending: 0, active: 0, suspended: 0 },
					organizerRequests: 0,
					organizerRequests: 0,
					recentPendingTasks: [],
				});
			}
		};
		fetchStats();
	}, []);

	const pieData = [
		{ name: "Khách hàng", value: stats.users.clients },
		{ name: "Ban tổ chức", value: stats.users.organizers },
	];
	const COLORS = ["#3B82F6", "#A855F7"];

	return (
		<div className="space-y-6">
			<div>
				<h2 className="text-2xl font-bold text-gray-800">📊 Tổng quan hệ thống</h2>
				<p className="text-sm text-gray-500 mt-1">Số liệu thống kê hoạt động của toàn sàn</p>
			</div>

			<div className="grid grid-cols-1 md:grid-cols-5 gap-4">
				<div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
					<div className="flex items-center justify-between mb-2">
						<h3 className="text-sm font-medium text-gray-500">Tổng người dùng</h3>
						<Users className="w-5 h-5 text-blue-500" />
					</div>
					<p className="text-2xl font-bold text-gray-800">{stats.users.total}</p>
					<div className="flex text-xs text-gray-500 mt-2 space-x-2">
						<span>
							Khách: <span className="font-semibold text-gray-700">{stats.users.clients}</span>
						</span>
						<span>•</span>
						<span>
							BTC: <span className="font-semibold text-gray-700">{stats.users.organizers}</span>
						</span>
					</div>
				</div>

				<div
					onClick={() => navigate("/admin/events?tab=pending")}
					className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm cursor-pointer hover:border-yellow-400 hover:shadow-md transition-all group">
					<div className="flex items-center justify-between mb-2">
						<h3 className="text-sm font-medium text-gray-500 group-hover:text-yellow-600">Sự kiện chờ duyệt</h3>
						<Clock className="w-5 h-5 text-yellow-500" />
					</div>
					<p className="text-2xl font-bold text-gray-800 group-hover:text-yellow-600">{stats.events.pending}</p>
					<p className="text-xs text-gray-500 mt-2">Đang chờ xử lý</p>
				</div>
				<div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
					<div className="flex items-center justify-between mb-2">
						<h3 className="text-sm font-medium text-gray-500">Sự kiện hoạt động</h3>
						<CheckSquare className="w-5 h-5 text-green-500" />
					</div>
					<p className="text-2xl font-bold text-gray-800">{stats.events.active}</p>
					<p className="text-xs text-gray-500 mt-2">Đang public trên sàn</p>
				</div>

				<div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
					<div className="flex items-center justify-between mb-2">
						<h3 className="text-sm font-medium text-gray-500">Sự kiện đình chỉ</h3>
						<XCircle className="w-5 h-5 text-red-500" />
					</div>
					<p className="text-2xl font-bold text-gray-800">{stats.events.suspended}</p>
					<p className="text-xs text-gray-500 mt-2">Vi phạm / Bị khóa</p>
				</div>

				<div
					onClick={() => navigate("/admin/organizers")}
					className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm cursor-pointer hover:border-purple-400 hover:shadow-md transition-all group">
					<div className="flex items-center justify-between mb-2">
						<h3 className="text-sm font-medium text-gray-500 group-hover:text-purple-600">Yêu cầu BTC</h3>
						<FileText className="w-5 h-5 text-purple-500" />
					</div>
					<p className="text-2xl font-bold text-gray-800 group-hover:text-purple-600">{stats.organizerRequests}</p>
					<p className="text-xs text-gray-500 mt-2">Đơn xin làm BTC</p>
				</div>
			</div>
			<div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
				<div className="lg:col-span-1 bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex flex-col min-h-75">
					<h3 className="text-lg font-semibold text-gray-800 mb-4">Tỷ lệ Người dùng</h3>
					<div className="flex-1 w-full min-h-55">
						<ResponsiveContainer
							width="100%"
							height="100%">
							<PieChart>
								<Pie
									data={pieData}
									cx="50%"
									cy="50%"
									innerRadius={60}
									outerRadius={80}
									paddingAngle={5}
									dataKey="value">
									{pieData.map((entry, index) => (
										<Cell
											key={`cell-${index}`}
											fill={COLORS[index % COLORS.length]}
										/>
									))}
								</Pie>
								<Tooltip formatter={(value) => [`${value} người`, "Số lượng"]} />
								<Legend
									verticalAlign="bottom"
									height={36}
								/>
							</PieChart>
						</ResponsiveContainer>
					</div>
				</div>
				<div className="lg:col-span-2 bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
					<div className="flex justify-between items-center mb-4">
						<h3 className="text-lg font-semibold text-gray-800">Cần xử lý gấp: Các yêu cầu mới</h3>
					</div>
					<div className="overflow-x-auto">
						<table className="w-full text-sm text-left">
							<thead className="bg-gray-50 text-gray-600 font-medium">
								<tr>
                                    <th className="px-4 py-3 rounded-tl-lg">Loại</th>
									<th className="px-4 py-3">Nội dung</th>
									<th className="px-4 py-3">Người gửi</th>
									<th className="px-4 py-3">Ngày gửi</th>
									<th className="px-4 py-3 rounded-tr-lg text-right">Hành động</th>
								</tr>
							</thead>
							<tbody>
								{stats.recentPendingTasks.map((task, index) => (
									<tr
										key={index}
										className="border-b last:border-0 hover:bg-gray-50 transition-colors">
                                        <td className="px-4 py-3 font-medium text-gray-800">
                                            {task.type === "event" ? <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded text-xs">Sự kiện</span> :
                                             task.type === "artist" ? <span className="bg-emerald-100 text-emerald-700 px-2 py-1 rounded text-xs">Nghệ sĩ</span> :
                                             <span className="bg-purple-100 text-purple-700 px-2 py-1 rounded text-xs">Ban tổ chức</span>}
                                        </td>
										<td className="px-4 py-3 font-medium text-gray-800">{task.name}</td>
										<td className="px-4 py-3 text-gray-600">{task.requester}</td>
										<td className="px-4 py-3 text-gray-600">{formatDate(task.date)}</td>
										<td className="px-4 py-3 text-right">
											<button
												onClick={() => navigate(task.link)}
												className="px-3 py-1 bg-[#1F7A54] text-white rounded-md hover:bg-[#155d3e] transition-colors">
												Xem & Duyệt
											</button>
										</td>
									</tr>
								))}
								{stats.recentPendingTasks.length === 0 && (
									<tr>
										<td
											colSpan="5"
											className="px-4 py-8 text-center text-gray-500">
											Không có yêu cầu nào cần duyệt
										</td>
									</tr>
								)}
							</tbody>
						</table>
					</div>
				</div>
			</div>
		</div>
	);
};

export default DashboardPage;
