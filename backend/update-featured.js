import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

async function run() {
  try {
    await mongoose.connect(process.env.MONGODB_URL);
    const db = mongoose.connection;
    const result = await db.collection('events').findOneAndUpdate(
      { name: { $regex: 'test3', $options: 'i' } },
      { $set: { isFeatured: true, status: 'published' } },
      { returnDocument: 'after' }
    );
    console.log("Updated Event:", result);
  } catch (error) {
    console.error(error);
  } finally {
    process.exit(0);
  }
}
run();
