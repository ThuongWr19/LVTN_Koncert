import mongoose from 'mongoose';

mongoose.connect('mongodb://root:Jq2N64XDukyUKw7S@ac-ojrwhyy-shard-00-00.7u5lbnq.mongodb.net:27017,ac-ojrwhyy-shard-00-01.7u5lbnq.mongodb.net:27017,ac-ojrwhyy-shard-00-02.7u5lbnq.mongodb.net:27017/?ssl=true&replicaSet=atlas-zj97gw-shard-0&authSource=admin&appName=koncert-database').then(async () => {
    const Event = mongoose.model('Event', new mongoose.Schema({}, { strict: false }));
    const events = await Event.find({'seatingLayout.blocks': { $exists: true }});
    let updatedCount = 0;
    
    for (const e of events) {
        let changed = false;
        if (e._doc && e._doc.seatingLayout && e._doc.seatingLayout.blocks) {
            e._doc.seatingLayout.blocks.forEach(b => {
                if (typeof b.x === 'string' || isNaN(b.x)) {
                    b.x = parseFloat(b.x) || 50;
                    changed = true;
                }
                if (typeof b.y === 'string' || isNaN(b.y)) {
                    b.y = parseFloat(b.y) || 50;
                    changed = true;
                }
            });
            if (changed) {
                await Event.updateOne({ _id: e._id }, { $set: { 'seatingLayout.blocks': e._doc.seatingLayout.blocks } });
                updatedCount++;
                console.log(`Updated event ${e._id}`);
            }
        }
    }
    console.log(`Done. Updated ${updatedCount} events.`);
    process.exit(0);
}).catch(console.error);
