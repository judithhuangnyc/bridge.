import { deleteTemporaryVideo, getStorage, normalizeGeminiMimeType, validObjectPath, VIDEO_BUCKET, VIDEO_TYPES } from "../lib/video-storage.mjs";

const GEMINI_BASE = "https://generativelanguage.googleapis.com/v1beta";
const GEMINI_UPLOAD = "https://generativelanguage.googleapis.com/upload/v1beta/files";

function getGeminiKey() {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("Gemini is not configured");
  return key;
}

async function deleteGeminiFile(fileName, apiKey) {
  if (!/^files\/[a-z0-9-]+$/.test(fileName || "")) return;
  try {
    const response = await fetch(`${GEMINI_BASE}/${fileName}`, { method: "DELETE", headers: { "x-goog-api-key": apiKey } });
    if (!response.ok) console.error("CLEANUP_FAILED", { target: "gemini", status: response.status });
  } catch (error) { console.error("CLEANUP_FAILED", { target: "gemini", message: error instanceof Error ? error.message : "unknown" }); }
}

async function uploadStoredVideoToGemini(objectPath, mimeType, apiKey) {
  const storage = getStorage();
  const { data: signed, error: signedError } = await storage.storage.from(VIDEO_BUCKET).createSignedUrl(objectPath, 60);
  if (signedError || !signed?.signedUrl) throw new Error("STORAGE_DOWNLOAD_FAILED");
  const videoResponse = await fetch(signed.signedUrl);
  if (!videoResponse.ok || !videoResponse.body) throw new Error("STORAGE_DOWNLOAD_FAILED");
  const length = videoResponse.headers.get("content-length");
  if (!length) throw new Error("STORAGE_DOWNLOAD_FAILED");
  const geminiMimeType = normalizeGeminiMimeType(mimeType);
  const start = await fetch(GEMINI_UPLOAD, {
    method: "POST",
    headers: { "x-goog-api-key": apiKey, "Content-Type": "application/json", "X-Goog-Upload-Protocol": "resumable", "X-Goog-Upload-Command": "start", "X-Goog-Upload-Header-Content-Length": length, "X-Goog-Upload-Header-Content-Type": geminiMimeType },
    body: JSON.stringify({ file: { display_name: objectPath } }),
  });
  const uploadUrl = start.headers.get("x-goog-upload-url");
  if (!start.ok || !uploadUrl) throw new Error("GEMINI_UPLOAD_FAILED");
  const finalize = await fetch(uploadUrl, {
    method: "POST",
    headers: { "Content-Type": geminiMimeType, "Content-Length": length, "X-Goog-Upload-Offset": "0", "X-Goog-Upload-Command": "upload, finalize" },
    body: videoResponse.body,
    duplex: "half",
  });
  if (!finalize.ok) throw new Error("GEMINI_UPLOAD_FAILED");
  const uploaded = await finalize.json();
  const file = uploaded.file;
  if (!file?.name || !file?.uri) throw new Error("GEMINI_UPLOAD_FAILED");
  return file;
}

async function generateVideoResult(file, apiKey) {
  const prompt = `You are Bridge, a careful writing assistant for crisis-affected learners. Understand what the speaker is communicating in this video. Accurately transcribe their spoken words and translate them into English when necessary. Then create a natural, clear English version while preserving the speaker's facts, names, dates, places, meaning, emotions, perspective, first-person voice, tense, and any uncertainty they express. Do not invent facts or add details that are not present. Visual information may only be used when it materially helps correctly interpret what the speaker is communicating. Do not narrate or describe the video.

Return valid JSON only with exactly these keys: transcript, clearEnglish, segments. Transcript must remain a transcript, not a polished essay. ClearEnglish must preserve the speaker's meaning. Segments must be an array of { start, end, text } when timings are reliable, otherwise an empty array.`;
  const response = await fetch(`${GEMINI_BASE}/models/gemini-3.5-flash:generateContent`, {
    method: "POST",
    headers: { "x-goog-api-key": apiKey, "Content-Type": "application/json" },
    // The REST examples use snake_case for file_data, mime_type, and file_uri.
    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }, { file_data: { mime_type: file.mimeType, file_uri: file.uri } }] }], generationConfig: { temperature: 0.2, responseMimeType: "application/json" } }),
  });
  if (!response.ok) throw new Error("GENERATION_FAILED");
  const payload = await response.json();
  const output = payload.candidates?.[0]?.content?.parts?.map((part) => part.text || "").join("");
  const result = JSON.parse(output);
  if (typeof result.transcript !== "string" || typeof result.clearEnglish !== "string") throw new Error("GENERATION_FAILED");
  return { transcript: result.transcript, clearEnglish: result.clearEnglish, segments: Array.isArray(result.segments) ? result.segments.filter((item) => item && typeof item.start === "string" && typeof item.end === "string" && typeof item.text === "string") : [] };
}

export default async (request) => {
  if (request.method !== "POST") return new Response("Method not allowed", { status: 405 });
  let objectPath = "";
  let geminiFileName = "";
  try {
    ({ objectPath, geminiFileName } = await request.json());
    const apiKey = getGeminiKey();
    if (!validObjectPath(objectPath)) return Response.json({ code: "FILE_PROCESSING_FAILED", error: "Bridge could not find your temporary video upload." }, { status: 400 });
    let file;
    if (!geminiFileName) {
      const storage = getStorage();
      const { data: metadata, error } = await storage.storage.from(VIDEO_BUCKET).list("video-stories", { search: objectPath.split("/")[1] });
      const object = metadata?.find((item) => `video-stories/${item.name}` === objectPath);
      if (error || !object?.metadata?.mimetype || !VIDEO_TYPES.includes(object.metadata.mimetype)) throw new Error("FILE_PROCESSING_FAILED");
      file = await uploadStoredVideoToGemini(objectPath, object.metadata.mimetype, apiKey);
      geminiFileName = file.name;
    } else {
      if (!/^files\/[a-z0-9-]+$/.test(geminiFileName)) throw new Error("FILE_PROCESSING_FAILED");
      const check = await fetch(`${GEMINI_BASE}/${geminiFileName}`, { headers: { "x-goog-api-key": apiKey } });
      if (!check.ok) throw new Error("FILE_PROCESSING_FAILED");
      file = await check.json();
    }
    if (file.state === "PROCESSING" || !file.state) return Response.json({ status: "processing", geminiFileName });
    if (file.state !== "ACTIVE") throw new Error("FILE_PROCESSING_FAILED");
    const result = await generateVideoResult(file, apiKey);
    await deleteGeminiFile(geminiFileName, apiKey);
    await deleteTemporaryVideo(objectPath);
    return Response.json({ status: "complete", ...result });
  } catch (error) {
    const code = error instanceof Error && /^(STORAGE_DOWNLOAD_FAILED|GEMINI_UPLOAD_FAILED|FILE_PROCESSING_FAILED|GENERATION_FAILED)$/.test(error.message) ? error.message : "FILE_PROCESSING_FAILED";
    console.error(code, { hasObjectPath: Boolean(objectPath), hasGeminiFile: Boolean(geminiFileName) });
    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey) await deleteGeminiFile(geminiFileName, apiKey);
    await deleteTemporaryVideo(objectPath);
    const messages = { STORAGE_DOWNLOAD_FAILED: "Bridge could not retrieve your private video. Please try again.", GEMINI_UPLOAD_FAILED: "Bridge could not prepare your video for processing. Please try again.", FILE_PROCESSING_FAILED: "Gemini could not process this video. Please try another file.", GENERATION_FAILED: "Bridge could not prepare your Clear English version. Please try again." };
    return Response.json({ code, error: messages[code] }, { status: 502 });
  }
};
