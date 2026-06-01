import express from "express";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";
import cors from "cors";
import { connectDB } from "./config/database.js";
import authRoutes from "./modules/auth/auth.route.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5001;

app.use(express.json());
app.use(cookieParser());
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true,
  }),
);

app.use("/api/auth", authRoutes);

app.get("/", (req, res) => {
  res.json({ message: "API đã chạy" });
});

connectDB().then(() => {
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Backend link: http://localhost:${PORT}`);
  });
});
