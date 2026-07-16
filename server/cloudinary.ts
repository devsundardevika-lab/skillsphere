import { v2 as cloudinary } from "cloudinary";
import fs from "fs";
import path from "path";

// Standard configuration
const isCloudinaryConfigured = !!(
  process.env.CLOUDINARY_CLOUD_NAME &&
  process.env.CLOUDINARY_API_KEY &&
  process.env.CLOUDINARY_API_SECRET
);

if (isCloudinaryConfigured) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
  console.log("Cloudinary successfully configured for asset storage.");
} else {
  console.log("Cloudinary credentials missing. Defaulting to local static files storage.");
}

// Make sure the uploads folder exists in case of fallback
const UPLOADS_DIR = path.join(process.cwd(), "public", "uploads");
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

export interface UploadedAsset {
  url: string;
  publicId: string;
}

/**
 * Uploads a file buffer or local file path to Cloudinary,
 * falling back to local static disk storage if Cloudinary is not configured.
 */
export async function uploadToStorage(
  file: Express.Multer.File,
  resourceType: "video" | "raw" | "auto" | "image" = "auto"
): Promise<UploadedAsset> {
  if (isCloudinaryConfigured) {
    try {
      if (file.path && fs.existsSync(file.path)) {
        // Disk storage based upload recommended for large files
        const result = await cloudinary.uploader.upload(file.path, {
          resource_type: resourceType,
          folder: resourceType === "raw" ? "skillsphere/pdfs" : "skillsphere",
          chunk_size: 6 * 1024 * 1024,
          type: "upload",
          access_mode: "public"
        });

        // Delete temp file after successful upload
        try {
          fs.unlinkSync(file.path);
        } catch (unlinkErr) {
          console.error("Failed to delete temp file:", unlinkErr);
        }

        return {
          url: result.secure_url,
          publicId: result.public_id,
        };
      } else if (file.buffer) {
        // Buffer upload (fallback if file is memory-based)
        return await new Promise<UploadedAsset>((resolve, reject) => {
          const useLargeStream = file.size > 10 * 1024 * 1024 || resourceType === "video";
          const uploadMethod = useLargeStream 
            ? cloudinary.uploader.upload_large_stream.bind(cloudinary.uploader)
            : cloudinary.uploader.upload_stream.bind(cloudinary.uploader);

          const uploadStream = uploadMethod(
            {
              resource_type: resourceType,
              folder: resourceType === "raw" ? "skillsphere/pdfs" : "skillsphere",
              chunk_size: 6 * 1024 * 1024, // 6MB chunks
              type: "upload",
              access_mode: "public"
            },
            (error, result) => {
              if (error) {
                console.error("Cloudinary uploading error: ", error);
                reject(error);
              } else if (result) {
                resolve({
                  url: result.secure_url,
                  publicId: result.public_id,
                });
              } else {
                reject(new Error("Cloudinary returned empty result."));
              }
            }
          );
          uploadStream.end(file.buffer);
        });
      }
    } catch (err) {
      console.warn("Cloudinary upload failed. Falling back to local static storage.", err);
    }
  }

  // Backup fallback: Save to local public/uploads directory and return host URL
  if (file.path && fs.existsSync(file.path)) {
    const fileName = path.basename(file.path);
    const appUrl = process.env.APP_URL || "http://localhost:3000";
    const fileUrl = `${appUrl}/uploads/${fileName}`;
    return {
      url: fileUrl,
      publicId: `local-${fileName}`,
    };
  }

  const uniquePrefix = Date.now() + "-" + Math.round(Math.random() * 1e9);
  const extension = path.extname(file.originalname || "") || (resourceType === "video" ? ".mp4" : ".pdf");
  const fileName = `${uniquePrefix}${extension}`;
  const filePath = path.join(UPLOADS_DIR, fileName);

  const dataBuffer = file.buffer || Buffer.from("");
  fs.writeFileSync(filePath, dataBuffer);

  // Return full static path URL (resolved over the client port/host)
  const appUrl = process.env.APP_URL || "http://localhost:3000";
  const fileUrl = `${appUrl}/uploads/${fileName}`;

  return {
    url: fileUrl,
    publicId: `local-${fileName}`,
  };
}
