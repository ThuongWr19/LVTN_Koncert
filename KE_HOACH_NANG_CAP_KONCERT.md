# KẾ HOẠCH TRIỂN KHAI NÂNG CẤP HỆ THỐNG KONCERT

**Chủ đề:** Phát triển chức năng Xuất PDF & Báo cáo Thống kê Nâng cao (BI)
**Công nghệ:** Node.js (Express), ReactJS (Vite), MongoDB (Aggregation Pipeline), Redis, PDFMake, JsBarcode.

## 1. MỤC TIÊU TỔNG QUÁT
- **Mục tiêu 1 (User/Admin):** Cho phép người dùng tải xuống Vé điện tử (có mã QR/Barcode) và Hóa đơn điện tử (Invoice) dưới định dạng PDF. Việc bổ sung Barcode nhằm tối ưu tốc độ check-in bằng máy quét chuyên dụng thay vì phải phóng to QR trên thiết bị di động.
- **Mục tiêu 2 (Organizer/Admin):** Xây dựng hệ thống Phân tích Thống kê Nâng cao (BI) sử dụng dữ liệu đa chiều (thời gian, hạng vé, khu vực). Hỗ trợ xuất báo cáo động (Excel/PDF) và áp dụng cơ chế lưu trữ đệm (cache) để đảm bảo hiệu suất hệ thống khi xử lý lượng dữ liệu lớn.

## 2. PHẦN A: XUẤT VÉ & HÓA ĐƠN PDF (CÓ BARCODE)
**Hiện trạng:** Hệ thống đã nhúng QR Code trong email xác nhận. Tuy nhiên, chưa có tính năng xuất file PDF chính thức và chưa hỗ trợ mã vạch (Barcode) phục vụ máy quét cầm tay.

### 2.1. Cập nhật Backend (Node.js / Express)
- **Thư viện yêu cầu:**
  - `pdfmake`: Đã tồn tại trong hệ thống, cần cấu hình bổ sung font chữ tiếng Việt.
  - `@jspdf/jsPDF` & `jspdf-autotable`: Hỗ trợ tạo hóa đơn có cấu trúc bảng biểu.
  - `jsbarcode` & `canvas`: Khởi tạo mã vạch (Code128 hoặc EAN-13) dưới định dạng hình ảnh để nhúng vào PDF.
- **API cần phát triển:**
  - `GET /api/tickets/:ticketId/export`: Truy xuất chi tiết vé, khởi tạo Barcode từ `ticketCode` (hoặc mã giao dịch), ghép nối vào layout PDF (bao gồm logo, tên sự kiện, khu vực, thời gian). Trả về stream định dạng `application/pdf`.
  - `GET /api/orders/:orderId/invoice`: Truy xuất thông tin Order và OrderItems. Khởi tạo PDF hóa đơn (Invoice) với chi tiết giá, giảm giá, thuế, tổng tiền và Barcode mã đơn hàng.
- **Logic xử lý:**
  - Khởi tạo `pdfTemplates` tại thư mục `services/pdfService.js`.
  - Bắt buộc: Truyền tải file qua cơ chế stream, không lưu trữ file vật lý trên server để tối ưu tài nguyên.

### 2.2. Cập nhật Frontend (ReactJS)
- **Giao diện:**
  - Tệp `TicketsContent.jsx`: Bổ sung thành phần nút "Tải vé PDF" cạnh nút "Xem QR".
  - Tệp `TransactionContent.jsx`: Bổ sung nút "Tải hóa đơn" tại giao diện chi tiết đơn hàng.
- **Logic xử lý:** Tích hợp gọi API với cấu hình `responseType: 'blob'`, sử dụng `URL.createObjectURL` để tự động tải file về thiết bị người dùng.

## 3. PHẦN B: XÂY DỰNG BÁO CÁO THỐNG KÊ NÂNG CAO (BI DASHBOARD)
**Hiện trạng:** Hệ thống đang sử dụng recharts với các API thống kê cơ bản. Dữ liệu thô (Raw Data) chưa qua xử lý tổng hợp, dẫn đến hiện tượng nghẽn cổ chai khi truy xuất dữ liệu trong khoảng thời gian dài.

### 3.1. Thiết kế Data Warehouse Mini (Aggregation Caching)
- **Cấu trúc dữ liệu:** Khởi tạo collection `report_snapshots` trong MongoDB.
- **Xử lý ngầm (Cron Job):** Cấu hình tự động chạy Aggregation Pipeline (chu kỳ 1 - 6 giờ/lần) để tính toán:
  - Doanh thu theo ngày/tuần/tháng (bao gồm phí nền tảng).
  - Tỷ lệ phân bổ bán vé theo hạng vé (Seat Type).
  - Tốc độ tăng trưởng người dùng mới theo kênh.
- **Lưu trữ & Cache:**
  - Dữ liệu tổng hợp được lưu vào `report_snapshots` gắn kèm `dateRange`.
  - Tích hợp Redis làm lớp cache (TTL: 15 phút) nhằm giảm tải cho Database đối với các truy vấn từ Admin.

### 3.2. Cập nhật Backend API
- `GET /api/admin/bi/dashboard`: Truy xuất dữ liệu ưu tiên từ `report_snapshots` hoặc cache. Chỉ tính toán real-time khi cache không tồn tại hoặc hết hạn.
- `GET /api/admin/bi/export`: Cung cấp khả năng xuất dữ liệu bảng hiện thời ra định dạng Excel (thư viện `xlsx`) và PDF (`pdfmake`).

### 3.3. Nâng cấp Frontend (Admin Dashboard)
- **Định tuyến:** Bổ sung route `/admin/bi-analytics`.
- **Trực quan hóa dữ liệu:**
  - Recharts Bar Chart: So sánh doanh thu chéo giữa các sự kiện.
  - Recharts Pie Chart: Phân bổ tỷ trọng người dùng.
  - Recharts Area Chart: Biểu diễn xu hướng tăng trưởng.
  - Bảng dữ liệu (`tanstack/react-table`): Xếp hạng Top 10 sự kiện doanh thu cao nhất, theo dõi tỷ lệ hủy đơn.
- **Tương tác:** Tích hợp bộ lọc thời gian nâng cao (Date Range Picker).

## 4. ĐÁNH GIÁ RỦI RO & PHƯƠNG ÁN XỬ LÝ (BỔ SUNG)
- **Rủi ro hiệu năng API tải PDF:** Xử lý render PDF đồng thời lượng lớn có thể gây quá tải CPU/RAM.
  - *Phương án:* Áp dụng Rate Limiting cho các API xuất PDF (`/export` và `/invoice`).
- **Rủi ro khóa CSDL khi chạy Aggregation:** Quá trình quét lượng dữ liệu lớn có thể gây ảnh hưởng đến các truy vấn đọc/ghi thông thường.
  - *Phương án:* Thiết lập Cron Job hoạt động vào khung giờ thấp điểm. Bổ sung index (chỉ mục) cho các trường thời gian và trạng thái trong CSDL để tối ưu pipeline.

## 5. QUY TẮC CAN THIỆP MÃ NGUỒN (BỔ SUNG)
- **Kiểm tra tính kế thừa:** Phân tích kỹ thư mục `frontend/src/utils/pdfUtils.js` hiện tại để tái sử dụng tối đa logic cấu trúc và nạp font tiếng Việt.
- **Quản lý dependencies:** Yêu cầu kiểm tra kỹ các thư viện hiện hữu trong `package.json` ở cả frontend và backend trước khi cài đặt mới (`jsbarcode`, `canvas`, `@jspdf/jsPDF`) nhằm tránh xung đột phiên bản.
- **Bảo vệ mã nguồn:** Tuyệt đối không chỉnh sửa hay thay đổi luồng gửi email đính kèm mã QR hiện tại. Các tính năng tạo PDF phải được đóng gói thành hàm tiện ích độc lập và gọi bổ sung vào tiến trình.

## 6. KẾ HOẠCH THỰC HIỆN (SPRINT)
- **Sprint 1 (Backend - PDF):** Cấu hình font tiếng Việt cho `pdfmake`. Phát triển và Unit Test API xuất vé PDF và hóa đơn PDF.
- **Sprint 2 (Frontend - PDF):** Tích hợp UI gọi API tải file. Kiểm thử tính phản hồi (responsive) trên thiết bị di động.
- **Sprint 3 (Backend - BI):** Xây dựng Aggregation Pipeline. Cấu hình Cron Job. Cài đặt và tích hợp Redis Middleware.
- **Sprint 4 (Frontend - BI):** Phát triển giao diện BI Dashboard. Liên kết dữ liệu biểu đồ với API `/bi/dashboard`. Xây dựng tính năng Export Excel.

## 7. TIÊU CHÍ ACCEPTANCE (ĐÁNH GIÁ HOÀN THÀNH)
1. **PDF Vé:** File xuất ra chứa Barcode chuẩn Code128, được cấu hình đúng tỷ lệ để tương thích và quét thành công bằng máy quét cầm tay phần cứng. Định dạng tên file: `[Mã Vé].pdf`.
2. **PDF Hóa đơn:** Thể hiện đầy đủ định danh người mua, sự kiện, mã giao dịch. Tổng tiền được hiển thị chính xác dưới dạng số và chữ.
3. **BI Dashboard:** Thời gian phản hồi API (sau khi qua cache) < 2 giây. Đảm bảo tối thiểu 3 loại biểu đồ tương tác (hover hiển thị tooltip). Tính năng Export Excel hoạt động chính xác tương ứng với dữ liệu đang hiển thị trên bảng lưới.
4. **Bảo mật & Phân quyền:**
   - Organizer chỉ được phép truy xuất hóa đơn thuộc các đơn hàng của sự kiện họ quản lý.
   - Routing Dashboard BI được bảo vệ, chỉ tài khoản cấp quyền Admin mới được phép truy cập.

---
**Tài liệu này đã được rà soát và bổ sung các tiêu chuẩn về đánh giá rủi ro, phân tích tính kế thừa mã nguồn để đảm bảo an toàn cho hệ thống hiện tại. Sẵn sàng để triển khai.**
