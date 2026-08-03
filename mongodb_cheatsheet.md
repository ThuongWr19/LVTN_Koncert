# 📚 Bảng Tra Cứu MongoDB (Cheat Sheet) cho Dự Án LVTN_Koncert

Tài liệu này tổng hợp các lệnh MongoDB (MQL) tương đương với SQL để bạn dễ dàng tra cứu và sử dụng trong MongoDB Compass hoặc Terminal `mongosh`.

## 1. TÌM KIẾM DỮ LIỆU (READ / SELECT)
Thay vì dùng `WHERE` như trong SQL, MongoDB dùng trực tiếp Object điều kiện ở tham số đầu tiên.

- **Tìm tất cả (SELECT * FROM users):** 
  ```javascript
  db.users.find({})
  ```
- **Tìm theo điều kiện (WHERE role = 'admin'):** 
  ```javascript
  db.users.find({ role: "admin" })
  ```
- **Chỉ lấy 1 kết quả (LIMIT 1):** 
  ```javascript
  db.users.findOne({ email: "test@gmail.com" })
  ```
- **So sánh Lớn hơn/Nhỏ hơn (WHERE amount > 100000):** 
  ```javascript
  db.orders.find({ finalAmount: { $gt: 100000 } })
  ```
  *(Các toán tử: `$gt` lớn hơn, `$gte` lớn hơn hoặc bằng, `$lt` nhỏ hơn, `$lte` nhỏ hơn hoặc bằng)*
- **Chứa chuỗi (LIKE '%gmail%'):** 
  ```javascript
  db.users.find({ email: { $regex: "gmail", $options: "i" } })
  ```
  *(Lưu ý: `$options: "i"` giúp không phân biệt chữ hoa, chữ thường)*
- **Tìm trong danh sách (WHERE status IN ('active', 'pending')):** 
  ```javascript
  db.events.find({ status: { $in: ["active", "pending"] } })
  ```
- **Kết hợp Sắp xếp & Phân trang (ORDER BY ... LIMIT ... OFFSET ...):** 
  ```javascript
  db.users.find({})
    .sort({ createdAt: -1 }) // -1 là giảm dần (mới nhất), 1 là tăng dần
    .skip(10)                // Bỏ qua 10 kết quả đầu
    .limit(5)                // Chỉ lấy 5 kết quả
  ```

## 2. THÊM DỮ LIỆU (CREATE / INSERT)
MongoDB không bắt buộc bạn phải điền đủ tất cả các cột như SQL.

- **Thêm 1 bản ghi:**
  ```javascript
  db.categories.insertOne({ 
      name: "Thể thao", 
      description: "Các sự kiện thể thao" 
  })
  ```
- **Thêm nhiều bản ghi cùng lúc:**
  ```javascript
  db.promocodes.insertMany([
      { code: "GIAM50", discountAmount: 50000 },
      { code: "GIAM100", discountAmount: 100000 }
  ])
  ```

## 3. CẬP NHẬT DỮ LIỆU (UPDATE)
Cú pháp chuẩn: `db.collection.update({ Điều kiện lọc }, { Hành động })`

- **Cập nhật 1 bản ghi:**
  ```javascript
  db.users.updateOne(
      { email: "khai@gmail.com" },       // Điều kiện lọc
      { $set: { status: "locked" } }     // Hành động
  )
  ```
- **Cập nhật nhiều bản ghi:**
  ```javascript
  db.events.updateMany(
      { status: "pending" },             
      { $set: { status: "locked" } }     
  )
  ```
- **Tăng/giảm giá trị số (Ví dụ: Cộng 50k vào ví):** 
  ```javascript
  db.users.updateOne({ email: "A" }, { $inc: { walletBalance: 50000 } })
  ```

## 4. XÓA DỮ LIỆU (DELETE)
*Cẩn thận khi dùng lệnh xóa nhiều!*

- **Xóa 1 bản ghi:**
  ```javascript
  db.orders.deleteOne({ _id: ObjectId("...") })
  ```
- **Xóa nhiều bản ghi (DELETE FROM events WHERE status = 'draft'):**
  ```javascript
  db.events.deleteMany({ status: "draft" })
  ```

## 5. THỐNG KÊ, GỘP BẢNG, JOIN (AGGREGATION)
Thay thế cho JOIN, GROUP BY, SUM, COUNT trong SQL. Dữ liệu sẽ đi qua một đường ống xử lý theo từng bước (stage).

```javascript
db.orders.aggregate([
    // Bước 1: $match (Giống WHERE) - Lọc dữ liệu trước
    { 
        $match: { status: "completed" } 
    },
    // Bước 2: $lookup (Giống LEFT JOIN) - Nối 2 bảng
    { 
        $lookup: { 
            from: "orderitems",       // Nối với bảng orderitems
            localField: "_id",        // Cột khóa chính ở orders
            foreignField: "orderId",  // Cột khóa ngoại ở orderitems
            as: "danh_sach_ve"        // Tên mảng chứa kết quả nối
        } 
    },
    // Bước 3: $group (Giống GROUP BY) - Gom nhóm và tính toán
    {
        $group: {
            _id: "$role",                         // Gom theo cột role
            so_luong_nguoi: { $sum: 1 },          // Đếm số lượng (COUNT)
            tong_doanh_thu: { $sum: "$revenue" }  // Cộng dồn cột revenue (SUM)
        }
    },
    // Bước 4: $project (Giống SELECT) - Chọn cột hiển thị
    {
        $project: {
            _id: 1,                // 1 = Hiện
            danh_sach_ve: 1,       // 1 = Hiện
            password: 0            // 0 = Ẩn
        }
    },
    // Bước 5: $sort (Giống ORDER BY) - Sắp xếp kết quả cuối
    { 
        $sort: { createdAt: -1 } 
    }
])
```
