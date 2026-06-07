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

export const uploadAvatar = multer({ storage: createStorage("avatars") });
export const uploadOrg = multer({ storage: createStorage("organizations") });
export const uploadEvent = multer({ storage: createStorage("events") });
export const uploadVenue = multer({ storage: createStorage("venues") });
export const uploadCloud = multer({ storage: createStorage("Users") });
