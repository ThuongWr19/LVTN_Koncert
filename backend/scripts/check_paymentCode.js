import mongoose from "mongoose";
import dotenv from "dotenv";
import { Order } from "../src/modules/orders/order.model.js";

dotenv.config();

const MONGODB_URL = process.env.MONGODB_URL || "mongodb://localhost:27017/koncert-database";

async function checkPaymentCode() {
    try {
        await mongoose.connect(MONGODB_URL);
        const total = await Order.countDocuments();
        const missing = await Order.countDocuments({ paymentCode: { $exists: false } });
        const missingNull = await Order.countDocuments({ paymentCode: null });
        
        console.log('Total orders:', total);
        console.log('Missing $exists: false:', missing);
        console.log('Missing null:', missingNull);

        const someMissing = await Order.find({ 
            $or: [
                { paymentCode: { $exists: false } },
                { paymentCode: null }
            ] 
        }).limit(5);

        for (const order of someMissing) {
            console.log('ID:', order._id, 'Payment method:', order.paymentMethod);
            order.paymentCode = 'KNC' + Date.now().toString().slice(-6) + Math.floor(Math.random()*1000);
            await order.save();
        }

        if (someMissing.length > 0) {
            // Fix all missing
            const allMissing = await Order.find({ 
                $or: [
                    { paymentCode: { $exists: false } },
                    { paymentCode: null }
                ] 
            });
            let fixed = 0;
            for (const order of allMissing) {
                order.paymentCode = 'KNC' + Date.now().toString().slice(-6) + Math.floor(Math.random()*1000);
                await order.save();
                fixed++;
            }
            console.log(`Fixed ${fixed} orders missing paymentCode.`);
        }

        process.exit(0);
    } catch (e) {
        console.error(e);
        process.exit(1);
    }
}
checkPaymentCode();
