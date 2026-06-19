import mongoose from "mongoose";
import dotenv from "dotenv";
dotenv.config();

import { Event, EventArtist } from "./src/modules/events/event.model.js";
import { Artist } from "./src/modules/artists/artist.model.js";

async function run() {
    await mongoose.connect(process.env.MONGODB_URL);
    const event = await Event.findOne();
    const artist = await Artist.create({ name: "New Test Artist " + Date.now() });

    // Mock req.body
    const reqBody = {
        name: "Updated Event Name",
        artists: JSON.stringify([{ _id: artist._id.toString(), name: artist.name }]),
    };

    const session = await mongoose.startSession();
    session.startTransaction();
    try {
        const { artists, ...updateData } = reqBody;

        const protectedFields = ["_id", "orgId", "createdBy", "createdAt"];
        Object.keys(reqBody).forEach((key) => {
            if (!protectedFields.includes(key)) event[key] = reqBody[key];
        });

        event.updatedAt = Date.now();
        await event.save(); // Look out for validation errors here!

        if (artists !== undefined) {
            await EventArtist.deleteMany({ eventId: event._id }, { session });

            let parsedArtists = [];
            if (typeof artists === "string") {
                parsedArtists = JSON.parse(artists);
            } else if (Array.isArray(artists)) {
                parsedArtists = artists;
            }

            if (parsedArtists.length > 0) {
                for (const art of parsedArtists) {
                    let foundArtist;
                    if (art._id) {
                        foundArtist = await Artist.findById(art._id).session(session);
                    }
                    if (foundArtist) {
                        await EventArtist.create([{ eventId: event._id, artistId: foundArtist._id }], { session });
                        console.log("Successfully created EventArtist inside transaction!");
                    }
                }
            }
        }
        await session.commitTransaction();
        console.log("Committed successfully!");
    } catch (e) {
        console.error("Error:", e);
        await session.abortTransaction();
    } finally {
        session.endSession();
        mongoose.disconnect();
    }
}

run().catch(console.error);
