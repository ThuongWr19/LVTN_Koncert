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
        
        console.log(`Found User: ${user.email} (ID: ${user._id})`);
        console.log(`Found Event: ${event.name} (ID: ${event._id})`);
        
        // Find tickets
        const tickets = await ticketsCol.find({
            ownerId: user._id,
            eventId: event._id
        }).toArray();
        
        console.log(`Found ${tickets.length} tickets for this user and event`);
        
        if (tickets.length > 0) {
            const ticketIds = tickets.map(t => t._id);
            const orderIds = [...new Set(tickets.map(t => t.orderId))].filter(id => id);
            
            console.log(`Orders associated:`, orderIds);
            
            const result = await ticketsCol.deleteMany({
                ownerId: user._id,
                eventId: event._id
            });
            console.log(`Deleted ${result.deletedCount} tickets.`);
            
            if (orderIds.length > 0) {
                const orderResult = await ordersCol.deleteMany({
                    _id: { $in: orderIds }
                });
                console.log(`Deleted ${orderResult.deletedCount} orders.`);
            }
            
            // Also need to adjust event soldTickets/etc if it's stored statically, but we'll just delete the tickets and orders
        }
    } catch (error) {
        console.error('Error:', error);
    } finally {
        await mongoose.disconnect();
    }
}

deleteTickets();
