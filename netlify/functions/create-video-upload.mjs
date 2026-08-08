/** Creates a short-lived Gemini resumable-upload session without exposing GEMINI_API_KEY. */
const VIDEO_TYPES = ["video/mp4", "video/quicktime", "video/webm"];
const MAX_VIDEO_BYTES = 100 * 1024 * 1024;

export default async (request) => {
  if (request.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return Response.json({ error: "Bridge AI is not configured yet." }, { status: 503 });

  try {
    const { name, mimeType, size } = await request.json();
    if (typeof name !== "string" || !VIDEO_TYPES.includes(mimeType) || !Number.isFinite(size) || size < 1 || size > MAX_VIDEO_BYTES) {
      return Response.json({ error: "Please upload an MP4, MOV, or WEBM video up to 100 MB." }, { status: 400 });
    }
    const response = await fetch(`https://generativelanguage.googleapis.com/upload/v1beta/files?key=${encodeURIComponent(apiKey)}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Upload-Protocol": "resumable",
        "X-Goog-Upload-Command": "start",
        "X-Goog-Upload-Header-Content-Length": String(size),
        "X-Goog-Upload-Header-Content-Type": mimeType,
      },
      body: JSON.stringify({ file: { display_name: name.slice(0, 512) } }),
    });
    const uploadUrl = response.headers.get("x-goog-upload-url");
    if (!response.ok || !uploadUrl) {
      console.error("Gemini video upload session could not be created", response.status);
      return Response.json({ error: "Bridge could not prepare your video upload. Please try again." }, { status: 502 });
    }
    // This opaque, single-use upload URL is temporary. It does not reveal the API key.
    return Response.json({ uploadUrl });
  } catch {
    return Response.json({ error: "Bridge could not prepare your video upload. Please try again." }, { status: 500 });
  }
};
