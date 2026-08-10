import { deleteTemporaryVideo, validObjectPath } from "../lib/video-storage.mjs";

export default async (request) => {
  if (request.method !== "POST") return new Response("Method not allowed", { status: 405 });
  try {
    const { objectPath, geminiFileName } = await request.json();
    if (validObjectPath(objectPath)) await deleteTemporaryVideo(objectPath);
    if (typeof geminiFileName === "string" && /^files\/[a-z0-9-]+$/.test(geminiFileName) && process.env.GEMINI_API_KEY) {
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/${geminiFileName}`, { method: "DELETE", headers: { "x-goog-api-key": process.env.GEMINI_API_KEY } });
      if (!response.ok) console.error("CLEANUP_FAILED", { target: "gemini", status: response.status });
    }
  } catch { console.error("CLEANUP_FAILED", { target: "supabase", message: "cleanup request failed" }); }
  return Response.json({ ok: true });
};
