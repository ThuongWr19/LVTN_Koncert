# 🏋️ Tổng Hợp Bài Tập Thực Hành MongoDB (Dự Án LVTN_Koncert)

Dưới đây là danh sách tổng hợp toàn bộ 16 bài tập từ cơ bản đến nâng cao để bạn luyện tập trực tiếp trên dữ liệu đồ án của mình thông qua Terminal `mongosh`.

---

## PHẦN 1: THÊM DỮ LIỆU (INSERT)

### Bài 1: Thêm 1 danh mục mới
Thêm 1 danh mục mới vào bảng `categories` có `name` là `"Thể thao"` và `description` là `"Các sự kiện thể thao, bóng đá, e-sports"`.
<details>
<summary>👉 <b>Xem đáp án</b></summary>
<pre><code>db.categories.insertOne({
    name: "Thể thao",
    description: "Các sự kiện thể thao, bóng đá, e-sports"
})</code></pre>
</details>

### Bài 2: Thêm User với cấu trúc lồng nhau
Thêm một người dùng mới vào bảng `users` tên là `"Nguyễn Văn A"`, `role` là `"customer"`, `status` là `"active"`. Thêm trường `address` là một Object chứa `city: "Hồ Chí Minh"` và `district: "Quận 1"`.
<details>
<summary>👉 <b>Xem đáp án</b></summary>
<pre><code>db.users.insertOne({
    full_name: "Nguyễn Văn A",
    email: "nguyenvana@gmail.com",
    role: "customer",
    status: "active",
    address: { city: "Hồ Chí Minh", district: "Quận 1" },
    createdAt: new Date()
})</code></pre>
</details>

### Bài 3: Thêm nhiều bản ghi cùng lúc
Thêm cùng lúc 2 mã giảm giá vào bảng `promocodes`: "WELCOME50" (giảm 50k, active) và "VIP100" (giảm 100k, active).
<details>
<summary>👉 <b>Xem đáp án</b></summary>
<pre><code>db.promocodes.insertMany([
    { code: "WELCOME50", discountAmount: 50000, status: "active" },
    { code: "VIP100", discountAmount: 100000, status: "active" }
])</code></pre>
</details>

---

## PHẦN 2: TÌM KIẾM DỮ LIỆU (FIND)

### Bài 4: Tìm kiếm cơ bản
Tìm tất cả người dùng trong bảng `users` có vai trò là Ban tổ chức (`role: "organizer"`).
<details>
<summary>👉 <b>Xem đáp án</b></summary>
<pre><code>db.users.find({ role: "organizer" })</code></pre>
</details>

### Bài 5: Lọc và Phép chiếu (Projection)
Tìm 5 người dùng đang bị khóa (`status: "locked"`). **Chỉ hiển thị tên (`full_name`) và giấu cột `_id`**.
<details>
<summary>👉 <b>Xem đáp án</b></summary>
<pre><code>db.users.find(
    { status: "locked" },
    { full_name: 1, _id: 0 }
).limit(5)</code></pre>
</details>

### Bài 6: Toán tử Regex (Chứa chuỗi)
Tìm các sự kiện trong bảng `events` có tên (`name`) chứa chữ `"concert"` (không phân biệt chữ hoa thường).
<details>
<summary>👉 <b>Xem đáp án</b></summary>
<pre><code>db.events.find({ name: { $regex: "concert", $options: "i" } })</code></pre>
</details>

### Bài 7: Toán tử So sánh lớn hơn
Tìm tất cả các đơn hàng (`orders`) đã thanh toán (`status: "completed"`) và có tổng số tiền (`finalAmount`) lớn hơn hoặc bằng 2.000.000 VNĐ.
<details>
<summary>👉 <b>Xem đáp án</b></summary>
<pre><code>db.orders.find({ 
    status: "completed", 
    finalAmount: { $gte: 2000000 } 
})</code></pre>
</details>

### Bài 8: Phân trang & Sắp xếp
Lấy danh sách 10 đơn hàng mới nhất vừa được tạo (sắp xếp giảm dần theo `createdAt`).
<details>
<summary>👉 <b>Xem đáp án</b></summary>
<pre><code>db.orders.find({}).sort({ createdAt: -1 }).limit(10)</code></pre>
</details>

### Bài 9: Đếm số lượng (Count)
Đếm xem hệ thống có tổng cộng bao nhiêu nhà tổ chức hợp lệ (bảng `organizations`, `status: "approved"`).
<details>
<summary>👉 <b>Xem đáp án</b></summary>
<pre><code>db.organizations.countDocuments({ status: "approved" })</code></pre>
</details>

---

## PHẦN 3: CẬP NHẬT VÀ XÓA (UPDATE / DELETE)

### Bài 10: Sửa trạng thái (Update Set)
Sự kiện có ID là `6a1c...` bị vi phạm. Hãy khóa nó lại bằng cách đổi `status` thành `"locked"`.
<details>
<summary>👉 <b>Xem đáp án</b></summary>
<pre><code>db.events.updateOne(
    { _id: ObjectId("THAY_ID_VÀO_ĐÂY") },
    { $set: { status: "locked" } }
)</code></pre>
</details>

### Bài 11: Cộng thêm giá trị (Update Inc) *(Bài tập mới)*
Ban tổ chức muốn tăng giá của hạng vé (bảng `tickettypes`) có ID là `6b2d...` thêm 50.000 VNĐ.
*(Gợi ý: Dùng toán tử `$inc`)*
<details>
<summary>👉 <b>Xem đáp án</b></summary>
<pre><code>db.tickettypes.updateOne(
    { _id: ObjectId("THAY_ID_VÀO_ĐÂY") },
    { $inc: { price: 50000 } }
)</code></pre>
</details>

### Bài 12: Xóa dữ liệu (Delete) *(Bài tập mới)*
Dọn dẹp hệ thống: Xóa tất cả các yêu cầu đăng ký ban tổ chức (bảng `organizerrequests`) đã bị từ chối (`status: "rejected"`).
<details>
<summary>👉 <b>Xem đáp án</b></summary>
<pre><code>db.organizerrequests.deleteMany({ status: "rejected" })</code></pre>
</details>

---

## PHẦN 4: ĐƯỜNG ỐNG XỬ LÝ DỮ LIỆU (AGGREGATION)

### Bài 13: Thống kê số lượng theo nhóm (Group)
Đếm xem hệ thống đang có bao nhiêu tài khoản ở mỗi vai trò (Gom nhóm theo `role`).
<details>
<summary>👉 <b>Xem đáp án</b></summary>
<pre><code>db.users.aggregate([
    {
        $group: {
            _id: "$role",
            tongSoNguoi: { $sum: 1 }
        }
    }
])</code></pre>
</details>

### Bài 14: Tính tổng doanh thu (Match + Group)
Tính tổng doanh thu (`finalAmount`) của tất cả các đơn hàng đã thanh toán thành công (`status: "completed"`).
<details>
<summary>👉 <b>Xem đáp án</b></summary>
<pre><code>db.orders.aggregate([
    { $match: { status: "completed" } },
    { 
        $group: { 
            _id: null, 
            tong_doanh_thu: { $sum: "$finalAmount" } 
        } 
    }
])</code></pre>
</details>

### Bài 15: Nối bảng (Lookup)
Lấy thông tin của đơn hàng có ID cụ thể, nối với bảng `orderitems` để xem khách đã mua những loại vé nào (đặt tên mảng là `danh_sach_ve_da_mua`).
<details>
<summary>👉 <b>Xem đáp án</b></summary>
<pre><code>db.orders.aggregate([
    { $match: { _id: ObjectId("THAY_ID_VÀO_ĐÂY") } },
    {
        $lookup: {
            from: "orderitems",
            localField: "_id",
            foreignField: "orderId",
            as: "danh_sach_ve_da_mua"
        }
    }
])</code></pre>
</details>

### Bài 16: Phức hợp nhiều Stage *(Bài tập mới)*
Lấy ra **Top 3** người dùng có số tiền trong ví (`walletBalance`) cao nhất. Chỉ hiển thị tên (`full_name`) và số dư ví.
*(Gợi ý pipeline: `$sort` giảm dần -> `$limit` lấy 3 -> `$project` chọn hiển thị).*
<details>
<summary>👉 <b>Xem đáp án</b></summary>
<pre><code>db.users.aggregate([
    { $sort: { walletBalance: -1 } },
    { $limit: 3 },
    { $project: { _id: 0, full_name: 1, walletBalance: 1 } }
])</code></pre>
</details>
