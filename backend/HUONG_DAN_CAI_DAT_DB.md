# Hướng Dẫn Cài Đặt và Chạy MongoDB Localhost

Tài liệu này cung cấp các bước chi tiết để cài đặt, cấu hình và chạy cơ sở dữ liệu MongoDB trên môi trường máy tính cá nhân (Localhost) dành cho việc chấm điểm và kiểm thử ứng dụng.

## 1. Tải và Cài đặt MongoDB Community Server
Đây là phần mềm lõi của cơ sở dữ liệu MongoDB để chạy trên máy chủ nội bộ.

1. Truy cập trang tải xuống chính thức của MongoDB: [MongoDB Community Download](https://www.mongodb.com/try/download/community).
2. Tại mục **Available Downloads**, chọn phiên bản hệ điều hành tương ứng (thường là Windows) và định dạng **MSI**.
3. Bấm **Download** và mở file `.msi` vừa tải về.
4. Chọn **Complete** (Cài đặt toàn bộ).
5. Tại màn hình **Service Configuration**, đảm bảo đã tích chọn **Install MongoD as a Service** (Cài đặt MongoDB như một dịch vụ nền). Để nguyên các thông số mặc định (Run as Network Service user).
6. Ở màn hình tiếp theo, đảm bảo hộp kiểm **Install MongoDB Compass** được chọn (MongoDB Compass là công cụ giao diện trực quan để quản lý dữ liệu).
7. Hoàn tất cài đặt (Next -> Install -> Finish).

## 2. Kiểm tra Trạng thái Dịch vụ MongoDB
Theo mặc định, dịch vụ MongoDB sẽ tự động khởi chạy sau khi cài đặt. Để đảm bảo cơ sở dữ liệu đã hoạt động:

1. Mở menu Start trên Windows, gõ `services.msc` và nhấn Enter để mở công cụ **Services**.
2. Tìm trong danh sách dịch vụ có tên là **MongoDB Server (MongoDB)**.
3. Kiểm tra cột **Status** (Trạng thái) phải là `Running`. Nếu chưa chạy, nhấn chuột phải vào dịch vụ đó và chọn **Start**.

## 3. Khôi Phục Cơ Sở Dữ Liệu Từ Bản Sao Lưu (Backup)
Dự án yêu cầu nạp trước dữ liệu để hệ thống có thể hoạt động đầy đủ chức năng. Vui lòng thực hiện 1 trong 2 cách sau tùy thuộc vào tệp dữ liệu đính kèm trong mã nguồn.

### Cách 3.1: Nạp dữ liệu bằng MongoDB Compass (Sử dụng file JSON/CSV)
1. Mở phần mềm **MongoDB Compass** (vừa cài đặt ở Bước 1).
2. Tại màn hình New Connection, để nguyên chuỗi kết nối mặc định `mongodb://localhost:27017` và bấm **Connect**.
3. Nhấp vào nút **[+]** bên cạnh chữ Databases ở thanh menu bên trái để tạo Database mới.
4. Nhập Database Name là `koncert-database` và Collection Name đầu tiên là `users` (hoặc tên tương ứng), sau đó bấm **Create Database**.
5. Nhấp vào Collection vừa tạo, chọn nút **Add Data** (màu xanh lá) -> chọn **Import File**.
6. Trỏ đường dẫn tới tệp JSON/CSV sao lưu và bấm **Import**. Lặp lại quy trình này với các bảng dữ liệu khác.

### Cách 3.2: Nạp dữ liệu bằng Command Line (Sử dụng thư mục Dump)
Nếu mã nguồn đính kèm thư mục sao lưu toàn diện (ví dụ: thư mục `database_backup`), vui lòng khôi phục bằng Command Line.
1. Đảm bảo đã cài đặt [MongoDB Database Tools](https://www.mongodb.com/try/download/database-tools) và cấu hình biến môi trường (Environment Variables) trỏ tới thư mục bin của công cụ.
2. Mở Command Prompt hoặc Terminal tại thư mục gốc của dự án (nơi chứa thư mục sao lưu).
3. Chạy lệnh sau để khôi phục:
   ```bash
   mongorestore --db koncert-database ./database_backup/koncert-database
   ```
4. Đợi Terminal báo hoàn tất.

## 4. Cấu hình Chuỗi Kết Nối trong Source Code
Bước cuối cùng là khai báo cho mã nguồn (Backend) biết đường dẫn kết nối tới cơ sở dữ liệu nội bộ vừa tạo.

1. Mở thư mục `backend` của mã nguồn dự án.
2. Tìm tệp tin `.env` (Nếu chưa có, hãy copy tệp `.env.example` và đổi tên thành `.env`).
3. Sửa biến môi trường kết nối cơ sở dữ liệu (ví dụ: `MONGODB_URL`) thành URL cục bộ. Thường sẽ có định dạng sau:
   ```env
   MONGODB_URL=mongodb://127.0.0.1:27017/koncert-database
   ```
4. Lưu tệp `.env`.
5. Mở Terminal tại thư mục `backend`, chạy lệnh `npm install` và sau đó khởi động ứng dụng bằng `npm start` (hoặc lệnh tương ứng quy định trong tài liệu).

---
**Lưu ý:** Cổng mặc định của MongoDB luôn là `27017` trừ khi bị xung đột với phần mềm khác trong máy tính.
