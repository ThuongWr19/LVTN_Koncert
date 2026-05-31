import express from "express";
import dotenv from "dotenv";
import { connectDB } from "./config/database.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5001;

app.use(express.json());

app.get("/", (req, res) => {
  res.json({ message: "API đã chạy" });
});

connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`Backend link: http://localhost:${PORT}`);
  });
});
