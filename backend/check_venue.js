import mongoose from "mongoose";

const checkDb = async () => {
    try {
        await mongoose.connect("mongodb://127.0.0.1:27017/LVTN_Koncert_DB_v2");

        // Find venues
        const db = mongoose.connection.db;
        const venues = await db.collection("venues").find({ seatingLayout: { $exists: true, $ne: null } }).toArray();

        console.log("Found venues with seatingLayout:", venues.length);
        if (venues.length > 0) {
            console.log("Sample seatingLayout keys:", Object.keys(venues[0].seatingLayout));
            if (venues[0].seatingLayout.sections) {
                console.log("Sections count:", venues[0].seatingLayout.sections.length);
            } else {
                console.log("NO sections property!");
                // dump what it looks like
                console.log(JSON.stringify(venues[0].seatingLayout).slice(0, 500));
            }
        }
    } catch (err) {
        console.error(err);
    } finally {
        process.exit();
    }
}
checkDb();
