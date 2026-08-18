const mongoose = require('mongoose');

const MONGODB_URL = 'mongodb://root:Jq2N64XDukyUKw7S@ac-ojrwhyy-shard-00-00.7u5lbnq.mongodb.net:27017,ac-ojrwhyy-shard-00-01.7u5lbnq.mongodb.net:27017,ac-ojrwhyy-shard-00-02.7u5lbnq.mongodb.net:27017/test?ssl=true&replicaSet=atlas-zj97gw-shard-0&authSource=admin&retryWrites=true&w=majority';

async function listEvents() {
    try {
        await mongoose.connect(MONGODB_URL);
        console.log('Connected to MongoDB');

        const db = mongoose.connection.db;
        const eventsCollection = db.collection('events');
        
        const events = await eventsCollection.find({}).toArray();
        console.log('Events:', events.map(e => e.name));
    } catch (error) {
        console.error('Error:', error);
    } finally {
        await mongoose.disconnect();
    }
}

listEvents();
