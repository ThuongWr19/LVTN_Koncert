import mongoose from 'mongoose';
import { Event } from './src/modules/events/event.model.js';
const MONGODB_URI = "mongodb://root:Jq2N64XDukyUKw7S@ac-ojrwhyy-shard-00-00.7u5lbnq.mongodb.net:27017,ac-ojrwhyy-shard-00-01.7u5lbnq.mongodb.net:27017,ac-ojrwhyy-shard-00-02.7u5lbnq.mongodb.net:27017/test?ssl=true&replicaSet=atlas-zj97gw-shard-0&authSource=admin&retryWrites=true&w=majority";

mongoose.connect(MONGODB_URI).then(async () => {
    const events = await Event.find({ startDate: { $gt: new Date() } }, 'name startDate').limit(5);
    console.log(events);
    process.exit(0);
});
