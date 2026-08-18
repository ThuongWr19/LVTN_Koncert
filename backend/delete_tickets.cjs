const mongoose = require('mongoose');

const MONGODB_URL = 'mongodb://root:Jq2N64XDukyUKw7S@ac-ojrwhyy-shard-00-00.7u5lbnq.mongodb.net:27017,ac-ojrwhyy-shard-00-01.7u5lbnq.mongodb.net:27017,ac-ojrwhyy-shard-00-02.7u5lbnq.mongodb.net:27017/test?ssl=true&replicaSet=atlas-zj97gw-shard-0&authSource=admin&retryWrites=true&w=majority';

async function deleteTickets() {
    try {
        await mongoose.connect(MONGODB_URL);
        console.log('Connected to MongoDB');

        const db = mongoose.connection.db;
        const usersCol = db.collection('users');
        const eventsCol = db.collection('events');
        const ticketsCol = db.collection('tickets');
        const ordersCol = db.collection('orders');
        
        const user = await usersCol.findOne({ email: 'customer4@gmail.com' });
        if (!user) {
            console.log('User not found');
            return;
        }
        
        const event = await eventsCol.findOne({ name: { $regex: /họa hồn/i } });
        if (!event) {
            console.log('Event not found');
            return;
        }
        
        // Find tickets
        const tickets = await ticketsCol.find({
            userId: user._id,
            eventId: event._id
        }).toArray();
        
        console.log(`Found ${tickets.length} tickets for this user and event`);
        
        if (tickets.length > 0) {
            const ticketResult = await ticketsCol.deleteMany({
                userId: user._id,
                eventId: event._id
            });
            console.log(`Deleted ${ticketResult.deletedCount} tickets.`);
        }
        
        // Find orders
        const orders = await ordersCol.find({
            userId: user._id,
            eventId: event._id
        }).toArray();
        
        console.log(`Found ${orders.length} orders for this user and event`);
        
        if (orders.length > 0) {
            const orderResult = await ordersCol.deleteMany({
                userId: user._id,
                eventId: event._id
            });
            console.log(`Deleted ${orderResult.deletedCount} orders.`);
        }
        
    } catch (error) {
        console.error('Error:', error);
    } finally {
        await mongoose.disconnect();
    }
}

deleteTickets();
