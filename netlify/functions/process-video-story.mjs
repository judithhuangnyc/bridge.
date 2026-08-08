/** Polls Gemini processing and, once ACTIVE, generates the transcript and Clear English rewrite. */
const FILES_BASE = "https://generativelanguage.googleapis.com/v1beta";

async function deleteFile(name, apiKey) {
  if (!name) return;
  try { await fetch(`${FILES_BASE}/${name}`, { method: "DELETE", headers: { "x-goog-api-key": apiKey } }); } catch { /* best-effort privacy cleanup */ }
}

export default async (request) => {
  if (request.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return Response.json({ error: "Bridge AI is not configured yet." }, { status: 503 });

  let fileName = "";
  try {
    ({ fileName } = await request.json());
    if (typeof fileName !== "string" || !/^files\/[a-z0-9-]+$/.test(fileName)) return Response.json({ error: "Bridge could not find that video upload." }, { status: 400 });
    const fileResponse = await fetch(`${FILES_BASE}/${fileName}`, { headers: { "x-goog-api-key": apiKey } });
    if (!fileResponse.ok) return Response.json({ error: "Bridge could not read your uploaded video. Please try again." }, { status: 502 });
    const file = await fileResponse.json();
    if (file.state === "PROCESSING" || !file.state) return Response.json({ status: "processing" });
    if (file.state !== "ACTIVE") { await deleteFile(fileName, apiKey); return Response.json({ error: "Gemini could not process this video. Please try another file." }, { status: 422 }); }

    const prompt = `You are Bridge, a careful writing assistant for crisis-affected learners. Understand what the speaker is communicating in this video. Accurately transcribe their spoken words and translate them into English when necessary. Then create a natural, clear English version while preserving the speaker's facts, names, dates, places, meaning, emotions, perspective, first-person voice, tense, and any uncertainty they express. Do not invent facts or add details that are not present. Visual information may only be used when it materially helps correctly interpret what the speaker is communicating. Do not narrate or describe the video.

Return valid JSON only with exactly these keys:
- transcript: a faithful transcript of what the person says. Prefer the original language when it can be reliably recovered; otherwise provide an accurate English transcript. Keep it as spoken language, not a polished essay.
- clearEnglish: a natural, clear English rewrite of the spoken story, preserving all facts, meaning, first-person perspective, tense, and emotion.
- segments: an array of optional subtitle segments. Each segment must contain start, end, and text strings. Return an empty array if timings are not reliable.

Do not return any other keys.`;
    const generation = await fetch(`${FILES_BASE}/models/gemini-3.5-flash:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }, { fileData: { mimeType: file.mimeType, fileUri: file.uri } }] }],
        generationConfig: { temperature: 0.2, responseMimeType: "application/json" },
      }),
    });
    if (!generation.ok) { await deleteFile(fileName, apiKey); return Response.json({ error: "Bridge could not prepare your Clear English version. Please try again." }, { status: 502 }); }
    const body = await generation.json();
    const text = body.candidates?.[0]?.content?.parts?.map((part) => part.text || "").join("");
    const result = JSON.parse(text);
    const validSegments = Array.isArray(result.segments) ? result.segments.filter((segment) => segment && typeof segment.start === "string" && typeof segment.end === "string" && typeof segment.text === "string") : [];
    if (typeof result.transcript !== "string" || typeof result.clearEnglish !== "string") throw new Error("Malformed Gemini response");
    await deleteFile(fileName, apiKey);
    return Response.json({ status: "complete", transcript: result.transcript, clearEnglish: result.clearEnglish, segments: validSegments });
  } catch (error) {
    await deleteFile(fileName, apiKey);
    console.error("Video story processing failed", error instanceof Error ? error.message : "unknown error");
    return Response.json({ error: "Bridge could not process this video. Please try again." }, { status: 500 });
  }
};
