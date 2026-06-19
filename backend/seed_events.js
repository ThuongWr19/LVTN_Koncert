import mongoose from "mongoose";
import dotenv from "dotenv";
import { User } from "./src/modules/users/user.model.js";
import { OrganizerMember } from "./src/modules/organizers/organizer.model.js";
import { Category, Venue } from "./src/modules/admin/admin.model.js";
import { Event, TicketType, SeatingChart, Section, Row, Seat } from "./src/modules/events/event.model.js";

dotenv.config();

const MONGODB_URL = process.env.MONGODB_URL;

async function seedEvents() {
    try {
        await mongoose.connect(MONGODB_URL);
        console.log("Connected to MongoDB");

        const user = await User.findOne({ email: "owner@gmail.com" });
        if (!user) {
            console.log("User owner@gmail.com not found!");
            process.exit(1);
        }

        const member = await OrganizerMember.findOne({ userId: user._id });
        if (!member || !member.orgId) {
            console.log("User is not part of any organization!");
            process.exit(1);
        }

        const orgId = member.orgId;

        const category = await Category.findOne();
        const venue = await Venue.findOne();

        if (!category || !venue) {
            console.log("No category or venue found.");
            process.exit(1);
        }

        // Clean up previous events by this user and all related seating data
        const oldEvents = await Event.find({ createdBy: user._id });
        const oldEventIds = oldEvents.map(e => e._id);
        
        await TicketType.deleteMany({ eventId: { $in: oldEventIds } });
        
        const oldCharts = await SeatingChart.find({ eventId: { $in: oldEventIds } });
        const oldChartIds = oldCharts.map(c => c._id);
        
        const oldSections = await Section.find({ chartId: { $in: oldChartIds } });
        const oldSectionIds = oldSections.map(s => s._id);
        
        const oldRows = await Row.find({ sectionId: { $in: oldSectionIds } });
        const oldRowIds = oldRows.map(r => r._id);
        
        await Seat.deleteMany({ rowId: { $in: oldRowIds } });
        await Row.deleteMany({ _id: { $in: oldRowIds } });
        await Section.deleteMany({ _id: { $in: oldSectionIds } });
        await SeatingChart.deleteMany({ _id: { $in: oldChartIds } });
        await Event.deleteMany({ _id: { $in: oldEventIds } });
        console.log("Cleared old events and seating charts.");

        const realEvents = [
            {
                name: "The Eras Tour - Vietnam Edition",
                description: "Một trong những tour diễn lớn nhất thế giới của Taylor Swift nay đã đến Việt Nam với sân khấu hoành tráng và âm nhạc đỉnh cao.\n\nChuyến lưu diễn Kỷ nguyên (The Eras Tour) là một hành trình âm nhạc xuyên suốt các giai đoạn sự nghiệp của Taylor Swift. Sự kiện mang đến một sân khấu ngoạn mục với hệ thống màn hình LED khổng lồ, hiệu ứng ánh sáng laser hiện đại và hàng loạt những bộ trang phục lộng lẫy được thiết kế riêng. Khán giả sẽ được đắm chìm trong không gian âm nhạc sống động, nơi mỗi bài hát đều là một câu chuyện được kể lại bằng âm thanh và hình ảnh tuyệt mỹ.\n\nHãy chuẩn bị tinh thần để cùng hòa vang những bản hit đình đám như 'Love Story', 'Blank Space', 'Shake It Off', và 'Anti-Hero' cùng hàng chục ngàn người hâm mộ khác trong một đêm diễn hứa hẹn sẽ ghi dấu ấn khó quên trong lịch sử âm nhạc Việt Nam.",
                imageUrl: "https://images.unsplash.com/photo-1540039155732-68c34f3c7e7b?w=800&auto=format&fit=crop"
            },
            {
                name: "Born Pink World Tour - Encore",
                description: "Sự trở lại của BLACKPINK tại Đông Nam Á với những màn trình diễn bùng nổ, hứa hẹn đem đến cho khán giả những trải nghiệm khó quên.\n\nĐêm nhạc Encore của Born Pink World Tour đánh dấu màn trình diễn chói sáng của 4 cô gái tài năng: Jisoo, Jennie, Rosé và Lisa. Với sự đầu tư khủng về âm thanh, ánh sáng và vũ đạo, buổi diễn chắc chắn sẽ khiến mọi Blink phải đứng ngồi không yên. Bạn sẽ được chứng kiến những màn vũ đạo sắc bén, giọng ca đầy nội lực và phong cách thời trang dẫn đầu xu hướng.\n\nĐừng bỏ lỡ cơ hội được đắm chìm trong biển búa hồng (lightstick), cùng hòa nhịp với 'How You Like That', 'Pink Venom' và 'DDU-DU DDU-DU'. Đây không chỉ là một buổi diễn âm nhạc, mà còn là một bữa tiệc thị giác và thính giác không thể bỏ lỡ.",
                imageUrl: "https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=800&auto=format&fit=crop"
            },
            {
                name: "Show của Đen - Hà Nội",
                description: "Đêm nhạc đặc biệt của Đen Vâu với những bản hit đình đám mang đậm chất thơ và sự chân thật của nghệ sĩ indie hàng đầu Việt Nam.\n\n'Show của Đen' không có những màn dàn dựng phô trương hay vũ đạo cầu kỳ, thay vào đó là sự mộc mạc, chân thành và chất thơ len lỏi qua từng lời rap. Đêm diễn là nơi để những tâm hồn đồng điệu cùng ngồi lại, chia sẻ những câu chuyện về thanh xuân, tình yêu, sự nghiệp và những trăn trở của tuổi trẻ.\n\nKhán giả sẽ được chìm đắm trong giai điệu quen thuộc của 'Anh Đếch Cần Gì Nhiều Ngoài Em', 'Mang Tiền Về Cho Mẹ', và 'Trốn Tìm'. Hãy đến để cùng Đen hát vang những tâm tư và tìm thấy chính mình trong từng câu chữ mộc mạc mà thấm đẫm tình đời.",
                imageUrl: "https://images.unsplash.com/photo-1493225457124-a1a2a5f6e80b?w=800&auto=format&fit=crop"
            },
            {
                name: "Music of the Spheres World Tour",
                description: "Coldplay mang đến trải nghiệm âm nhạc kết hợp cùng hiệu ứng ánh sáng ngoạn mục, thân thiện với môi trường.\n\nMusic of the Spheres World Tour là một kỷ nguyên mới của nghệ thuật biểu diễn trực tiếp, nơi âm nhạc giao thoa cùng công nghệ và trách nhiệm với môi trường. Ban nhạc Coldplay cam kết giảm thiểu khí thải carbon bằng cách sử dụng sàn nhảy tạo năng lượng và hệ thống ánh sáng LED tiết kiệm điện.\n\nVới các vòng tay phát sáng được phát cho mỗi khán giả, cả sân vận động sẽ biến thành một bầu trời đầy sao lấp lánh hòa nhịp cùng những giai điệu kinh điển như 'Yellow', 'Fix You', 'Viva La Vida' và 'My Universe'. Một đêm diễn mang thông điệp mạnh mẽ về tình yêu, hy vọng và sự gắn kết của nhân loại.",
                imageUrl: "https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=800&auto=format&fit=crop"
            },
            {
                name: "LIVESHOW CHÂN TRỜI RỰC RỠ",
                description: "Cùng Hà Anh Tuấn viết tiếp những câu chuyện tình yêu lãng mạn qua giọng hát trầm ấm và không gian âm nhạc đẳng cấp.\n\nLiveshow 'Chân Trời Rực Rỡ' là dự án âm nhạc đầy tâm huyết của ca sĩ Hà Anh Tuấn. Điểm nhấn của chương trình là sự kết hợp độc đáo giữa âm nhạc đương đại và những nét văn hóa truyền thống, cùng sự xuất hiện của các khách mời đặc biệt và dàn nhạc giao hưởng hoành tráng.\n\nGiọng hát nam tính, truyền cảm cùng cách dẫn dắt câu chuyện duyên dáng của Hà Anh Tuấn sẽ đưa khán giả đi qua nhiều cung bậc cảm xúc khác nhau. Đêm nhạc hứa hẹn mang đến một không gian nghệ thuật tinh tế, nồng nàn và đầy chất thơ, làm xao xuyến trái tim của những người yêu nhạc.",
                imageUrl: "https://images.unsplash.com/photo-1526478806334-5fd488fcaabc?w=800&auto=format&fit=crop"
            }
        ];

        for (let i = 0; i < 5; i++) {
            const evtData = realEvents[i];
            
            // Set date to 2026
            const startDate = new Date(`2026-08-0${i+1}T19:00:00Z`); // e.g. August 1st - 5th, 2026
            const endDate = new Date(startDate);
            endDate.setHours(endDate.getHours() + 4);

            const evt = new Event({
                orgId: orgId,
                name: evtData.name,
                description: evtData.description,
                imageUrl: evtData.imageUrl,
                categoryId: category._id,
                venueId: venue._id,
                eventType: "single",
                startDate: startDate,
                endDate: endDate,
                visibility: "public",
                status: "published",
                createdBy: user._id,
            });
            await evt.save();

            // Create SeatingChart
            const chart = new SeatingChart({
                eventId: evt._id,
                venueId: venue._id,
            });
            await chart.save();

            const saleStart = new Date();
            const saleEnd = new Date(evt.startDate);

            if (venue.seatingLayout && venue.seatingLayout.zones && venue.seatingLayout.zones.length > 0) {
                for (let zIndex = 0; zIndex < venue.seatingLayout.zones.length; zIndex++) {
                    const zone = venue.seatingLayout.zones[zIndex];
                    const isVIP = zone.name.toLowerCase().includes('vip');
                    const price = isVIP ? 2500000 : 800000 + (zIndex * 100000);
                    const quantity = zone.rows.length * zone.cols.length;
                    
                    // 1. Create TicketType
                    const ticketType = new TicketType({
                        eventId: evt._id,
                        name: zone.name,
                        description: `Vé thuộc khu vực ${zone.name}`,
                        price: price,
                        quantity: quantity > 0 ? quantity : 100,
                        type: isVIP ? "seated" : "standing",
                        saleStart: saleStart,
                        saleEnd: saleEnd,
                        status: "available",
                    });
                    await ticketType.save();

                    // 2. Create Section
                    const section = new Section({
                        chartId: chart._id,
                        zoneId: zone.id,
                        name: zone.name,
                        color: zone.color,
                        ticketTypeId: ticketType._id,
                        seatingType: "reserved",
                        capacity: quantity,
                        rows: zone.rows,
                        cols: zone.cols,
                    });
                    await section.save();

                    // 3. Create Rows and Seats
                    const rowsToSave = [];
                    const seatsToSave = [];
                    for (const rowIndex of zone.rows) {
                        const row = new Row({
                            sectionId: section._id,
                            label: String.fromCharCode(65 + rowIndex), // A, B, C...
                            positionYOffset: rowIndex,
                        });
                        rowsToSave.push(row);

                        for (const colIndex of zone.cols) {
                            const seatId = `${rowIndex}_${colIndex}`;
                            if (venue.seatingLayout.disabledSeats && venue.seatingLayout.disabledSeats.includes(seatId)) continue;
                            
                            const isReserved = venue.seatingLayout.reservedSeats && venue.seatingLayout.reservedSeats.includes(seatId);

                            const seat = new Seat({
                                rowId: row._id,
                                label: `${colIndex + 1}`, // 1, 2, 3...
                                status: isReserved ? "unavailable" : "available",
                                positionXOffset: colIndex,
                            });
                            seatsToSave.push(seat);
                        }
                    }
                    await Row.insertMany(rowsToSave);
                    await Seat.insertMany(seatsToSave);
                }
            } else {
                console.log(`No seating layout found for venue, skipping detailed seating map for event ${evt.name}`);
            }
        }

        console.log(`Successfully inserted 5 sample events in 2026 with fully configured seating charts!`);
    } catch (err) {
        console.error("Error seeding events:", err);
    } finally {
        await mongoose.disconnect();
        console.log("Disconnected from MongoDB");
    }
}

seedEvents();
