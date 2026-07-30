const mongoose = require('mongoose');
mongoose.connect('mongodb://localhost:27017/lvtn_koncert').then(async () => {
    const Event = mongoose.model('Event', new mongoose.Schema({}, { strict: false }));
    const events = await Event.find({'seatingLayout.blocks': { $exists: true }});
    events.forEach(e => {
        e.seatingLayout.blocks.forEach(b => {
            if(typeof b.x === 'string' || typeof b.y === 'string' || isNaN(b.x) || isNaN(b.y)) {
                console.log('Event', e._id, 'Block', b.id, 'x:', b.x, 'y:', b.y);
            }
        });
    });
    process.exit(0);
});
