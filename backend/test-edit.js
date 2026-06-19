import mongoose from "mongoose";
import dotenv from "dotenv";
dotenv.config();

import { Event, Artist, EventArtist } from "./src/modules/events/event.model.js";

async function run() {
    await mongoose.connect(process.env.MONGODB_URL);
    console.log("Connected");

    // Fetch an event
    const event = await Event.findOne();
    if (!event) return console.log("No event found");

    console.log("Event ID:", event._id);

    // Create a new artist
    const newArtist = await Artist.create({ name: "Testing Artist " + Date.now(), description: "desc" });
    console.log("Created artist:", newArtist._id);

    // Test the transaction
    const session = await mongoose.startSession();
    session.startTransaction();
    try {
        await EventArtist.deleteMany({ eventId: event._id }, { session });
        console.log("Deleted old artists");

        await EventArtist.create([{ eventId: event._id, artistId: newArtist._id }], { session });
        console.log("Created new EventArtist");

        await session.commitTransaction();
        console.log("Success! Transaction committed.");
    } catch (e) {
        console.error("Transaction Error:", e);
        await session.abortTransaction();
    } finally {
        session.endSession();
        mongoose.disconnect();
    }
}

run().catch(console.error);
