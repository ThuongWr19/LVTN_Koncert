import { useState, useRef } from "react";
import { useDispatch } from "react-redux";
import toast from "react-hot-toast";
import userServices from "../../../services/userServices";
import { setCredentials } from "../../../store/slices/authSlice";
import { Edit2, Lock, ShieldCheck } from "lucide-react";
import Input from "../../../components/common/Input";
import PasswordInput from "../../../components/common/PasswordInput";
import Button from "../../../components/common/Button";
import { CaseSensitive, Mail, Phone } from "lucide-react";
import { isValidPhone } from "../../../utils/validators";
import { DEFAULT_AVATAR } from "../../../utils/constants";

const ProfileContent = ({ user, refreshProfile }) => {
	const fileInputRef = useRef(null);
	const dispatch = useDispatch();

	const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);
	const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
	const [selectedFile, setSelectedFile] = useState(null);
	const [avatarPreview, setAvatarPreview] = useState(user?.avatarUrl || DEFAULT_AVATAR);

	const getNames = (fullName) => {
		if (!fullName) return { firstName: "", lastName: "" };
		const parts = fullName.trim().split(" ");
		const lastName = parts.length > 1 ? parts[0] : "";
		const firstName = parts.slice(1).join(" ") || parts[0];
		return { firstName, lastName };
	};

	const initialNames = getNames(user?.full_name);

	const [formData, setFormData] = useState({
		firstName: initialNames.firstName,
		lastName: initialNames.lastName,
		phone: user?.phone || "",
	});
	const [passwordData, setPasswordData] = useState({
		oldPassword: "",
		newPassword: "",
		confirmNewPassword: "",
	});

	const handleProfileChange = (e) => {
		const { name, value } = e.target;
		setFormData((prev) => ({ ...prev, [name]: value }));
	};

	const handlePasswordChange = (e) => {
		const { name, value } = e.target;
		setPasswordData((prev) => ({ ...prev, [name]: value }));
	};

	const handleImageChange = (e) => {
		const file = e.target.files[0];
		if (file) {
			if (file.size > 10 * 1024 * 1024) {
				toast.error("Kích thước file không được vượt quá 10MB");
				e.target.value = null;
				return;
			}
			setSelectedFile(file);
			setAvatarPreview(URL.createObjectURL(file));
		}
	};

	const handleSaveProfile = async (e) => {
		e.preventDefault();
		setIsUpdatingProfile(true);
		if (formData.phone && !isValidPhone(formData.phone)) {
			toast.error("Số điện thoại không hợp lệ!");
			return;
		}
		try {
			const submitData = new FormData();
			const fullName = `${formData.lastName} ${formData.firstName}`.trim();

			submitData.append("fullName", fullName);
			submitData.append("phone", formData.phone);
			if (selectedFile) submitData.append("avatar", selectedFile);
			const response = await userServices.updateMe(submitData);
			if (response.data) {
				toast.success("Cập nhật hồ sơ thành công!");

				const updatedUser = response.data.data.user;
				const currentToken = localStorage.getItem("accessToken");
				dispatch(setCredentials({ user: updatedUser, accessToken: currentToken }));
				localStorage.setItem("user", JSON.stringify(updatedUser));

				if (refreshProfile) refreshProfile();
			}
		} catch (error) {
			toast.error(error.response?.data?.message || "Cập nhật thất bại. Vui lòng kiểm tra lại!");
		} finally {
			setIsUpdatingProfile(false);
		}
	};

	const handleSavePassword = async (e) => {
		e.preventDefault();
		if (passwordData.newPassword !== passwordData.confirmNewPassword) return toast.error("Mật khẩu xác nhận không khớp!");
		setIsUpdatingPassword(true);

		try {
			const response = await userServices.changePassword({
				oldPassword: passwordData.oldPassword,
				newPassword: passwordData.newPassword,
				confirmNewPassword: passwordData.confirmNewPassword,
			});
			if (response.data) {
				toast.success("Đổi mật khẩu thành công!");
				setPasswordData({ oldPassword: "", newPassword: "", confirmNewPassword: "" });
			}
		} catch (error) {
			toast.error(error.response?.data?.message || "Cập nhật thất bại. Vui lòng kiểm tra lại!");
		} finally {
			setIsUpdatingPassword(false);
		}
	};

	return (
		<div className="w-full">
			<div className="mb-6">
				<h2 className="text-lg uppercase font-black tracking-wider text-gray-900">Cài đặt tài khoản</h2>
				<p className="text-base text-gray-700 mt-1">Quản lý thông tin tài khoản của bạn</p>
			</div>
			<form
				onSubmit={handleSaveProfile}
				className="flex flex-col md:flex-row justify-center gap-8 mb-6">
				<div className="w-full md:w-1/3 bg-white border border-gray-400 rounded-2xl p-6 flex flex-col items-center justify-center text-center shadow-sm">
					<div className="relative mb-4">
						<div className="w-60 h-60 rounded-full overflow-hidden border-2 border-white shadow-md bg-gray-400">
							<img
								src={avatarPreview ? avatarPreview : ""}
								alt="Avatar"
								className="w-full h-full object-cover"
							/>
						</div>
						<input
							type="file"
							ref={fileInputRef}
							onChange={handleImageChange}
							accept=".jpg, .jpeg, .png, .webp"
							className="hidden"
						/>
						<button
							type="button"
							onClick={() => fileInputRef.current?.click()}
							className="absolute bottom-0 right-0 bg-[#1F7A54] text-white p-1.5 rounded-full shadow-sm hover:scale-110 transition-transform border-2 border-white focus:outline-none">
							<Edit2 className="w-3.5 h-3.5" />
						</button>
					</div>
					<div className="flex flex-col items-center">
						<h3 className="text-xl font-bold text-gray-900 leading-tight">{user?.full_name || "Khách"}</h3>
						<p className="text-sm text-emerald-700 mt-1">({user?.email})</p>
					</div>
				</div>

				<div className="w-full md:w-2/3 bg-white border border-gray-300 rounded-2xl p-6 md:p-8 shadow-sm flex flex-col">
					<div className="flex justify-center items-center mb-6">
						<h3 className="text-lg font-bold tracking-widest text-gray-900 uppercase">Thông tin cá nhân</h3>
					</div>
					<div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-5">
						<Input
							name="lastName"
							label="Họ"
							value={formData.lastName}
							onChange={handleProfileChange}
							icon={CaseSensitive}
						/>
						<Input
							name="firstName"
							label="Tên"
							value={formData.firstName}
							onChange={handleProfileChange}
							icon={CaseSensitive}
						/>
					</div>
					<div className="mb-5">
						<Input
							label="Địa chỉ Email"
							value={user?.email || ""}
							icon={Mail}
							disabled
						/>
					</div>
					<div className="mb-6">
						<Input
							name="phone"
							label="Số điện thoại"
							value={formData.phone}
							onChange={handleProfileChange}
							icon={Phone}
						/>
					</div>
					<div className="mt-auto flex justify-end">
						<Button
							type="submit"
							disabled={isUpdatingProfile}
							className="w-auto px-8 py-2.5 mt-0 rounded-lg">
							{isUpdatingProfile ? "Đang lưu..." : "Lưu thay đổi"}
						</Button>
					</div>
				</div>
			</form>
			<form
				onSubmit={handleSavePassword}
				className="w-full bg-white border border-gray-300 rounded-2xl p-6 md:p-8 shadow-sm flex flex-col">
				<div className="flex justify-start items-center mb-6 border-b border-gray-400 pb-4">
					<h3 className="text-lg font-bold tracking-widest text-gray-900 uppercase">Đổi mật khẩu</h3>
				</div>
				<div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-6">
					<PasswordInput
						name="oldPassword"
						label="Mật khẩu hiện tại"
						value={passwordData.oldPassword}
						onChange={handlePasswordChange}
						icon={Lock}
						required
						placeholder="••••••••"
					/>
					<PasswordInput
						name="newPassword"
						label="Mật khẩu mới"
						value={passwordData.newPassword}
						onChange={handlePasswordChange}
						icon={ShieldCheck}
						required
						placeholder="••••••••"
					/>
					<PasswordInput
						name="confirmNewPassword"
						label="Nhập lại mật khẩu mới"
						value={passwordData.confirmNewPassword}
						onChange={handlePasswordChange}
						icon={ShieldCheck}
						required
						placeholder="••••••••"
					/>
				</div>
				<div className="mt-auto flex justify-end">
					<Button
						type="submit"
						disabled={isUpdatingPassword}
						className="w-auto px-8 py-2.5 mt-0 rounded-lg">
						{isUpdatingPassword ? "Đang xử lý..." : "Cập nhật mật khẩu"}
					</Button>
				</div>
			</form>
		</div>
	);
};

export default ProfileContent;
