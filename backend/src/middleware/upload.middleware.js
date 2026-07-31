import { v2 as cloudinary } from "cloudinary";
import multer from "multer";
import { CloudinaryStorage } from "multer-storage-cloudinary-v2";
import dotenv from "dotenv";

dotenv.config();

cloudinary.config({
	cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
	api_key: process.env.CLOUDINARY_API_KEY,
	api_secret: process.env.CLOUDINARY_API_SECRET,
});

const createStorage = (folderName) => {
	return new CloudinaryStorage({
		cloudinary: cloudinary,
		params: {
			folder: `koncert_${folderName}`,
			allowed_formats: ["jpg", "jpeg", "png", "webp", "pdf"],
			resource_type: "auto",
		},
	});
};

export const uploadAvatar = multer({ storage: createStorage("avatars"), limits: { fileSize: 10 * 1024 * 1024, fieldSize: 50 * 1024 * 1024 } });
export const uploadOrg = multer({ storage: createStorage("organizations"), limits: { fileSize: 10 * 1024 * 1024, fieldSize: 50 * 1024 * 1024 } });
export const uploadEvent = multer({ storage: createStorage("events"), limits: { fileSize: 10 * 1024 * 1024, fieldSize: 50 * 1024 * 1024 } });
export const uploadVenue = multer({ storage: createStorage("venues"), limits: { fileSize: 10 * 1024 * 1024, fieldSize: 50 * 1024 * 1024 } });
export const uploadArtist = multer({ storage: createStorage("artists"), limits: { fileSize: 10 * 1024 * 1024, fieldSize: 50 * 1024 * 1024 } });
export const uploadCloud = multer({ storage: createStorage("Users"), limits: { fileSize: 10 * 1024 * 1024, fieldSize: 50 * 1024 * 1024 } });