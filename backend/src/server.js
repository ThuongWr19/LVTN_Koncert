import express from "express";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";
import cors from "cors";
import { connectDB } from "./config/database.js";
import { setupSwagger } from "./config/swagger.js";
import authRoutes from "./modules/auth/auth.route.js";
import adminRoutes from "./modules/admin/admin.route.js";
import eventRoutes from "./modules/events/event.route.js";
import organizerRoutes from "./modules/organizers/organizer.route.js";
import userRoutes from "./modules/users/user.route.js";
import ticketRoutes from "./modules/tickets/ticket.route.js";
import notificationRoutes from "./modules/notifications/notification.route.js";
import publicRoutes from "./modules/public/public.route.js";
import reportRoutes from "./modules/reports/report.route.js";
import artistRoutes from "./modules/artists/artist.route.js";
import orderRoutes from "./modules/orders/order.route.js";
import paymentRoutes from "./modules/payments/payment.route.js";
import voucherRoutes from "./modules/vouchers/voucher.route.js";
import { getSettings } from "./modules/admin/controllers/admin.system.controller.js";
import { getCategories, getVenues } from "./modules/admin/controllers/admin.venue.controller.js";
import { checkMaintenanceMode } from "./middleware/middleware.js";
import morgan from "morgan";
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5001;

app.use(cookieParser());
app.use(cors({ origin: true, credentials: true }));

app.use("/api/payment", paymentRoutes);

app.use(checkMaintenanceMode);
app.use(express.json());

// morgan.token('local-date', function(req, res) {
//     return new Date().toLocaleString('en-GB', { timeZone: 'Asia/Ho_Chi_Minh' }).replace(',', '');
// });
// const customMorganFormat = '[:local-date] :method :url :status :response-time ms - :res[content-length]';
// app.use(morgan(customMorganFormat, {
//     skip: (req, res) => req.originalUrl.startsWith('/api/notifications') || req.url.startsWith('/api/notifications')
// }));
setupSwagger(app);

app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/events", eventRoutes);
app.use("/api/organizers", organizerRoutes);
app.use("/api/users", userRoutes);
app.use("/api/tickets", ticketRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/public", publicRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/artists", artistRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/vouchers", voucherRoutes);

app.get("/api/settings", getSettings);
app.get("/api/categories", getCategories);
app.get("/api/venues", getVenues);
app.get("/", (req, res) => {
    res.json({ message: "API đã chạy" });
});

app.use((err, req, res, next) => {
    if (err.code === "LIMIT_FILE_SIZE") {
        return res
            .status(400)
            .json({ success: false, message: "Kích thước file quá lớn. Vui lòng tải lên file nhỏ hơn 10MB." });
    }
    next(err);
});

import { startOrderCronJob } from "./cron/orderCron.js";
import { startImageCleanupCronJob } from "./cron/imageCleanupCron.js";
import { startResaleCronJob } from "./cron/resaleCron.js";
import { startSeatCronJob } from "./cron/seatCron.js";
import { startTransferCronJob } from "./cron/transferCron.js";
import { scheduleEscrowRelease } from "./cron/escrowReleaseCron.js";
import { scheduleCancellationTimeout } from "./cron/cancellationTimeoutCron.js";
import { initCronJobs } from "./jobs/cronjob.js";
import biService from "./services/biService.js";
import http from "http";
import { Server } from "socket.io";
import { setupSocketHandlers } from "./socket.js";

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: true, credentials: true } });

app.set("io", io);
global.io = io;
setupSocketHandlers(io);

connectDB().then(() => {
    server.listen(PORT, "0.0.0.0", () => {
        console.log(`Backend link: http://localhost:${PORT}`);
        console.log(`Swagger docs: http://localhost:${PORT}/api-docs`);

        startOrderCronJob();
        startImageCleanupCronJob();
        startResaleCronJob();
        startSeatCronJob();
        startTransferCronJob();
        scheduleEscrowRelease();
        scheduleCancellationTimeout();
        initCronJobs();
        biService.runCronJobs();
    });
});
