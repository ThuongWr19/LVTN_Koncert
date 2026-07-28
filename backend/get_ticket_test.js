import mongoose from "mongoose";
import dotenv from "dotenv";
dotenv.config();

import { TicketTransfer } from "./src/modules/tickets/ticket.model.js";

async function getTransferId() {
    try {
        await mongoose.connect(process.env.MONGODB_URL);
        
        // Cố tình gỡ khóa toàn bộ các vé đang treo để bạn test lại từ đầu
        await TicketTransfer.updateMany(
            { transferType: "resale", status: "pending" },
            { $set: { lockedUntil: null, lockedByOrderId: null } }
        );

        // Lấy 1 đơn đăng bán
        const transfer = await TicketTransfer.findOne({ transferType: "resale", status: "pending" });
        
        if (transfer) {
            console.log("\n=== TÌM THẤY 1 TIN ĐĂNG BÁN TRÊN SÀN (Đã được mở khóa) ===");
            console.log("Transfer ID (Để điền vào Postman): " + transfer._id.toString());
            console.log("=========================================================\n");
        } else {
            console.log("\n❌ Không có vé nào đang được rao bán. Vui lòng lấy User 1 đăng bán vé lại (Bước 2) trước khi test mua.");
        }
    } catch (error) {
        console.error(error);
    } finally {
        process.exit(0);
    }
}
getTransferId();
