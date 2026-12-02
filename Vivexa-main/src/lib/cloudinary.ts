import { v2 as cloudinary } from "cloudinary";

export function getSharedCloudinaryCloudName(): string {
  return (
    process.env.CLOUDINARY_CLOUD_NAME?.trim() ||
    process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME?.trim() ||
    ""
  );
}

export function getSharedCloudinaryStatus() {
  const cloudName = getSharedCloudinaryCloudName();
  const hasUploadPreset = Boolean(process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET?.trim());
  const hasSignedCredentials = Boolean(
    cloudName &&
      process.env.CLOUDINARY_API_KEY?.trim() &&
      process.env.CLOUDINARY_API_SECRET?.trim()
  );
  return {
    cloudName: cloudName || null,
    hasUploadPreset,
    hasSignedCredentials,
    configured: Boolean(cloudName && (hasUploadPreset || hasSignedCredentials)),
  };
}

export function ensureSharedCloudinaryConfig(): string {
  const cloudName = getSharedCloudinaryCloudName();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error(
      "Cloudinary server credentials are not configured. Set CLOUDINARY_CLOUD_NAME (or NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME), CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.",
    );
  }
  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true,
  });
  return cloudName;
}

cloudinary.config({
  cloud_name: getSharedCloudinaryCloudName() || undefined,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

export { cloudinary };
