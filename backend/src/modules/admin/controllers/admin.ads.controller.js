import { AdvertisementPackage } from "../../organizers/advertisement.model.js";

// [GET] /api/admin/advertisements/packages
export const getAdvertisementPackages = async (req, res) => {
    try {
        const filter = req.query.all === "true" ? {} : { status: "active" };
        const packages = await AdvertisementPackage.find(filter).sort({ price: 1 });
        return res.status(200).json({ success: true, data: packages });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi hệ thống", error: error.message });
    }
}

// [POST] /api/admin/advertisements/packages
export const createAdvertisementPackage = async (req, res) => {
    try {
        const { name, durationInDays, price, originalPrice, bonusDays, status } = req.body;
        const newPackage = await AdvertisementPackage.create({ 
            name, 
            durationInDays, 
            price, 
            originalPrice: originalPrice || null, 
            bonusDays: bonusDays || 0, 
            status 
        });
        return res.status(201).json({ success: true, message: "Tạo gói quảng cáo thành công", data: newPackage });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi hệ thống", error: error.message });
    }
}

// [PUT] /api/admin/advertisements/packages/:id
export const updateAdvertisementPackage = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, durationInDays, price, originalPrice, bonusDays, status } = req.body;
        
        const updatedPackage = await AdvertisementPackage.findByIdAndUpdate(
            id,
            { 
                name, 
                durationInDays, 
                price, 
                originalPrice: originalPrice || null, 
                bonusDays: bonusDays || 0, 
                status 
            },
            { new: true, runValidators: true }
        );

        if (!updatedPackage) {
            return res.status(404).json({ success: false, message: "Không tìm thấy gói quảng cáo" });
        }

        return res.status(200).json({ success: true, message: "Cập nhật thành công", data: updatedPackage });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi hệ thống", error: error.message });
    }
}



