import mongoose from "mongoose";

export const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URL);
    console.log("Kết nối MONGODB thành công!");
  } catch (error) {
    console.log("Kết nối MONGODB thất bại:", error);
    process.exit(1);
  }
}
