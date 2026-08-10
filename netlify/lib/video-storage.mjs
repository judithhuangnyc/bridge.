import { createClient } from "@supabase/supabase-js";

export const VIDEO_BUCKET = process.env.SUPABASE_VIDEO_BUCKET || "bridge-video-temp";
export const VIDEO_TYPES = ["video/mp4", "video/quicktime", "video/webm"];
export const MAX_VIDEO_BYTES = 50 * 1024 * 1024;

export function getStorage() {
  const url = process.env.SUPABASE_URL;
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!url || !secret) throw new Error("Supabase video storage is not configured");
  return createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });
}

export function validObjectPath(path) {
  return typeof path === "string" && /^video-stories\/[a-z0-9-]+\.[a-z0-9]+$/i.test(path);
}

export function normalizeGeminiMimeType(mimeType) {
  // Browsers report Apple MOV files as video/quicktime; Gemini documents video/mov.
  return mimeType === "video/quicktime" ? "video/mov" : mimeType;
}

export async function deleteTemporaryVideo(path) {
  if (!validObjectPath(path)) return;
  try {
    const storage = getStorage();
    const { error } = await storage.storage.from(VIDEO_BUCKET).remove([path]);
    if (error) console.error("CLEANUP_FAILED", { target: "supabase", message: error.message });
  } catch (error) {
    console.error("CLEANUP_FAILED", { target: "supabase", message: error instanceof Error ? error.message : "unknown" });
  }
}
