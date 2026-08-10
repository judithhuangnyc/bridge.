import { randomUUID } from "node:crypto";
import { getStorage, MAX_VIDEO_BYTES, VIDEO_BUCKET, VIDEO_TYPES } from "../lib/video-storage.mjs";

export default async (request) => {
  if (request.method !== "POST") return new Response("Method not allowed", { status: 405 });
  try {
    const { name, mimeType, size } = await request.json();
    if (typeof name !== "string" || !VIDEO_TYPES.includes(mimeType) || !Number.isFinite(size) || size < 1 || size > MAX_VIDEO_BYTES) {
      return Response.json({ code: "STORAGE_UPLOAD_INIT_FAILED", error: "Please upload an MP4, MOV, or WEBM video up to 50 MB." }, { status: 400 });
    }
    const extension = name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "video";
    const path = `video-stories/${randomUUID()}.${extension}`;
    const storage = getStorage();
    const { data, error } = await storage.storage.from(VIDEO_BUCKET).createSignedUploadUrl(path);
    if (error || !data?.signedUrl) {
      console.error("STORAGE_UPLOAD_INIT_FAILED", { message: error?.message || "missing signed URL" });
      return Response.json({ code: "STORAGE_UPLOAD_INIT_FAILED", error: "Bridge could not prepare your private video upload. Please try again." }, { status: 502 });
    }
    // The signed URL/token can upload only this private object; no service-role key is exposed.
    return Response.json({ path, signedUrl: data.signedUrl });
  } catch (error) {
    console.error("STORAGE_UPLOAD_INIT_FAILED", { message: error instanceof Error ? error.message : "unknown" });
    return Response.json({ code: "STORAGE_UPLOAD_INIT_FAILED", error: "Bridge could not prepare your private video upload. Please try again." }, { status: 500 });
  }
};
