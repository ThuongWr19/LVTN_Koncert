import { Globe, Share2, Users } from 'lucide-react';

const Footer = () => {
  return (
    <footer className="bg-[#303030] text-gray-300 py-16 font-sans">
      <div className="max-w-7xl mx-auto px-4 md:px-8 grid grid-cols-1 md:grid-cols-4 gap-12">


        <div className="col-span-1 md:col-span-1">
          <h2 className="text-2xl font-black text-white tracking-wider mb-6">KONCERT</h2>
          <p className="text-sm text-gray-400 mb-8 leading-relaxed max-w-sm">
            Nền tảng kiến tạo và kết nối những trải nghiệm giải trí đẳng cấp nhất tại Việt Nam. Tin cậy, Nhanh chóng, Chuyên nghiệp.
          </p>
          <div className="flex gap-3">
            <button className="w-10 h-10 rounded-full bg-gray-700/50 flex items-center justify-center hover:bg-gray-600 transition-colors">
              <Globe className="w-5 h-5 text-gray-300" />
            </button>
            <button className="w-10 h-10 rounded-full bg-gray-700/50 flex items-center justify-center hover:bg-gray-600 transition-colors">
              <Share2 className="w-5 h-5 text-gray-300" />
            </button>
            <button className="w-10 h-10 rounded-full bg-gray-700/50 flex items-center justify-center hover:bg-gray-600 transition-colors">
              <Users className="w-5 h-5 text-gray-300" />
            </button>
          </div>
        </div>


        <div className="col-span-1">
          <h3 className="text-sm font-bold text-white mb-6 uppercase tracking-wider">Khám phá</h3>
          <ul className="space-y-4 text-sm text-gray-400">
            <li><a href="#" className="hover:text-white transition-colors">Tất cả sự kiện</a></li>
            <li><a href="#" className="hover:text-white transition-colors">Địa điểm phổ biến</a></li>
            <li><a href="#" className="hover:text-white transition-colors">Nghệ sĩ xu hướng</a></li>
          </ul>
        </div>


        <div className="col-span-1">
          <h3 className="text-sm font-bold text-white mb-6 uppercase tracking-wider">Đối tác</h3>
          <ul className="space-y-4 text-sm text-gray-400">
            <li><a href="#" className="hover:text-white transition-colors">Tổ chức sự kiện</a></li>
            <li><a href="#" className="hover:text-white transition-colors">Giải pháp doanh nghiệp</a></li>
            <li><a href="#" className="hover:text-white transition-colors">Đại lý phân phối</a></li>
          </ul>
        </div>


        <div className="col-span-1">
          <h3 className="text-sm font-bold text-white mb-6 uppercase tracking-wider">Hỗ trợ</h3>
          <ul className="space-y-4 text-sm text-gray-400">
            <li><a href="#" className="hover:text-white transition-colors">Trung tâm trợ giúp</a></li>
            <li><a href="#" className="hover:text-white transition-colors">Điều khoản sử dụng</a></li>
            <li><a href="#" className="hover:text-white transition-colors">Chính sách bảo mật</a></li>
          </ul>
        </div>

      </div>
    </footer>
  );
};

export default Footer;
