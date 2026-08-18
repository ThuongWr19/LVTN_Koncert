const mongoose = require('mongoose');

const MONGODB_URL = 'mongodb://root:Jq2N64XDukyUKw7S@ac-ojrwhyy-shard-00-00.7u5lbnq.mongodb.net:27017,ac-ojrwhyy-shard-00-01.7u5lbnq.mongodb.net:27017,ac-ojrwhyy-shard-00-02.7u5lbnq.mongodb.net:27017/test?ssl=true&replicaSet=atlas-zj97gw-shard-0&authSource=admin&retryWrites=true&w=majority';

async function checkUser() {
    try {
        await mongoose.connect(MONGODB_URL);
        
        const db = mongoose.connection.db;
        const usersCol = db.collection('users');
        const ticketsCol = db.collection('tickets');
        const ordersCol = db.collection('orders');
        const eventsCol = db.collection('events');
        
        const user = await usersCol.findOne({ email: 'customer4@gmail.com' });
        if (!user) return console.log('User not found');
        
        const userTickets = await ticketsCol.find({ userId: user._id }).toArray();
        console.log(`userId tickets: ${userTickets.length}`);
        
        const ownerTickets = await ticketsCol.find({ ownerId: user._id }).toArray();
        console.log(`ownerId tickets: ${ownerTickets.length}`);
        
        const allTickets = [...userTickets, ...ownerTickets];
        if (allTickets.length > 0) {
            console.log('Ticket event IDs:', allTickets.map(t => t.eventId));
        }

        const orders = await ordersCol.find({ userId: user._id }).toArray();
        console.log(`Orders: ${orders.length}`);
        if (orders.length > 0) {
            console.log('Order event IDs:', orders.map(o => o.eventId));
            for (let order of orders) {
                const event = await eventsCol.findOne({ _id: order.eventId });
                console.log(`Order ${order._id} for event ${event ? event.name : 'Unknown'}`);
            }
        }
    } catch (error) {
        console.error('Error:', error);
    } finally {
        await mongoose.disconnect();
    }
}

checkUser();
