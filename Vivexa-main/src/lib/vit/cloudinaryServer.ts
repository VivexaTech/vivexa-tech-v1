import { cloudinary, ensureSharedCloudinaryConfig } from "@/lib/cloudinary";

export async function deleteCloudinaryVideo(publicId: string): Promise<void> {
  if (!publicId?.trim()) return;
  ensureSharedCloudinaryConfig();
  const result = await cloudinary.uploader.destroy(publicId, { resource_type: "video" });
  if (result.result !== "ok" && result.result !== "not found") {
    throw new Error(`Cloudinary delete failed: ${result.result}`);
  }
}

export function buildVideoThumbnailUrl(cloudName: string, publicId: string): string {
  return `https://res.cloudinary.com/${cloudName}/video/upload/so_0,w_400,h_225,c_fill,q_auto/${publicId}.jpg`;
}
