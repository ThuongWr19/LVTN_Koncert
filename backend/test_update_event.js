import mongoose from 'mongoose';
import { Event } from './src/modules/events/event.model.js';
import axios from 'axios';

const MONGODB_URI = "mongodb://root:Jq2N64XDukyUKw7S@ac-ojrwhyy-shard-00-00.7u5lbnq.mongodb.net:27017,ac-ojrwhyy-shard-00-01.7u5lbnq.mongodb.net:27017,ac-ojrwhyy-shard-00-02.7u5lbnq.mongodb.net:27017/test?ssl=true&replicaSet=atlas-zj97gw-shard-0&authSource=admin&retryWrites=true&w=majority";

async function testUpdate() {
    await mongoose.connect(MONGODB_URI);
    const event = await Event.findOne({ status: "draft" });
    if (!event) return console.log("No draft event");
    console.log("Event:", event._id);
    
    try {
        const res = await axios.put(`http://localhost:5000/api/events/${event._id}`, {
            name: "Test Update",
            venueId: event.venueId ? event.venueId.toString() : undefined,
            artists: "[]"
        }, {
            headers: { 'Content-Type': 'application/json' }
        });
        console.log(res.data);
    } catch (e) {
        console.error("Error updating event:", e.response ? e.response.data : e.message);
    }
    process.exit(0);
}

testUpdate();
