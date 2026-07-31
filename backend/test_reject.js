import mongoose from "mongoose";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import { WithdrawalRequest } from "./src/modules/payments/payment.model.js";
import { OrgWalletTransaction, Organization } from "./src/modules/organizers/organizer.model.js";
import { AuditLog } from "./src/modules/admin/admin.model.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, ".env") });

async function testReject() {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("Connected to DB");

    const withdrawalId = "6a6c7df59cb64a50471b1caf"; // From user error
    const adminNote = "Test reject";
    const userId = new mongoose.Types.ObjectId(); // Fake admin ID

    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const withdrawal = await WithdrawalRequest.findById(withdrawalId).session(session);
        if (!withdrawal) throw new Error("Withdrawal not found");

        withdrawal.status = "rejected";
        withdrawal.adminNote = adminNote;
        await withdrawal.save({ session });

        if (withdrawal.orgId) {
            await Organization.findByIdAndUpdate(withdrawal.orgId, { $inc: { walletBalance: withdrawal.amount } }, { session });
            await OrgWalletTransaction.findOneAndUpdate(
                { referenceId: withdrawal._id, type: "withdrawal" },
                { status: "failed", description: `Bị từ chối: ${adminNote}` },
                { session }
            );
            await OrgWalletTransaction.create([{
                orgId: withdrawal.orgId,
                amount: withdrawal.amount,
                type: "refund",
                status: "success",
                referenceId: withdrawal._id,
                description: "Hoàn tiền do lệnh rút bị từ chối"
            }], { session });
        }

        await AuditLog.create([{
            actor_id: userId,
            action: "reject_withdrawal",
            target_type: "WithdrawalRequest",
            target_id: withdrawal._id,
            severity: "warning",
            reason: adminNote
        }], { session });

        await session.commitTransaction();
        session.endSession();
        console.log("Success!");
    } catch (e) {
        await session.abortTransaction();
        session.endSession();
        console.error("Error during rejection:", e);
    } finally {
        await mongoose.disconnect();
    }
}

testReject();
