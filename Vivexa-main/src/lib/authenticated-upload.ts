import { getClientAuth } from "@/lib/firebase/client";

export type UploadFolder =
  | "employees"
  | "projects"
  | "services"
  | "blogs"
  | "countries"
  | "logos";

export async function uploadImageFile(file: File, folder: UploadFolder) {
  const user = getClientAuth().currentUser;
  const token = user ? await user.getIdToken() : null;
  const formData = new FormData();
  formData.append("file", file);
  formData.append("folder", folder);

  let response = await fetch("/api/upload", {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: formData,
  });

  if (response.status === 401 && user) {
    const freshToken = await user.getIdToken(true).catch(() => null);
    if (freshToken && freshToken !== token) {
      const retryBody = new FormData();
      retryBody.append("file", file);
      retryBody.append("folder", folder);
      response = await fetch("/api/upload", {
        method: "POST",
        headers: { Authorization: `Bearer ${freshToken}` },
        body: retryBody,
      });
    }
  }

  const payload = (await response.json()) as { url?: string; error?: string };
  if (!response.ok || !payload.url) {
    throw new Error(payload.error || "Upload failed");
  }

  return payload.url;
}
