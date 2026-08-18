const mongoose = require('mongoose');

const MONGODB_URL = 'mongodb://root:Jq2N64XDukyUKw7S@ac-ojrwhyy-shard-00-00.7u5lbnq.mongodb.net:27017,ac-ojrwhyy-shard-00-01.7u5lbnq.mongodb.net:27017,ac-ojrwhyy-shard-00-02.7u5lbnq.mongodb.net:27017/test?ssl=true&replicaSet=atlas-zj97gw-shard-0&authSource=admin&retryWrites=true&w=majority';

async function updateEvent() {
    try {
        await mongoose.connect(MONGODB_URL);
        console.log('Connected to MongoDB');

        const db = mongoose.connection.db;
        const eventsCollection = db.collection('events');
        
        // Find the event named "Họa Hồn"
        const event = await eventsCollection.findOne({ name: { $regex: /họa hồn/i } });
        
        if (event) {
            console.log('Found event:', event.name);
            
            // Update endDate to a past date, e.g., yesterday
            const pastDate = new Date();
            pastDate.setDate(pastDate.getDate() - 2); // 2 days ago
            
            await eventsCollection.updateOne(
                { _id: event._id },
                { 
                    $set: { 
                        endDate: pastDate,
                        status: 'completed'
                    } 
                }
            );
            
            console.log('Successfully updated event to completed state with a past endDate.');
        } else {
            console.log('Event "Họa Hồn" not found.');
        }
    } catch (error) {
        console.error('Error:', error);
    } finally {
        await mongoose.disconnect();
    }
}

updateEvent();
