import { performance } from "node:perf_hooks";

const GEMINI_MODELS = ["gemini-3.5-flash", "gemini-3.5-flash-lite"];
const ATTEMPT_TIMEOUT_MS = 25_000;
const GENERATION_BUDGET_MS = 50_000;
const BUSY_MESSAGE = "Bridge AI is busy right now. Please try again in a moment.";

/**
 * Server-only Gemini proxy. GEMINI_API_KEY is read by Netlify at runtime and
 * is never returned to, bundled with, or otherwise exposed to the browser.
 */
export default async (request) => {
  const deadline = performance.now() + GENERATION_BUDGET_MS;
  if (request.method !== "POST") return new Response("Method not allowed", { status: 405 });

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return Response.json({ error: "Bridge AI is not configured yet." }, { status: 503 });

  try {
    const { story, image } = await request.json();
    const imageTypes = ["image/jpeg", "image/png", "image/webp"];
    const hasStory = typeof story === "string" && story.trim().length >= 10;
    const hasImage = image && typeof image.data === "string" && imageTypes.includes(image.mimeType);
    if (!hasStory && !hasImage) return Response.json({ error: "Please write your story or upload a JPG, JPEG, PNG, or WEBP image." }, { status: 400 });
    if (hasStory && story.length > 15000) return Response.json({ error: "Please keep your story under 15,000 characters." }, { status: 400 });
    // Base64 expands an image by about one third. This cap supports the 4 MB UI limit
    // while staying within practical serverless request limits.
    if (hasImage && image.data.length > 5_600_000) return Response.json({ error: "Please choose an image smaller than 4 MB." }, { status: 400 });

    const prompt = `You are Bridge, a careful writing assistant for crisis-affected learners. Rewrite ONLY the user's supplied story into clear, natural English. Preserve the writer's authentic voice, emotions, facts, original meaning, point of view, and tense. Correct grammar and improve clarity, but NEVER add, assume, exaggerate, or invent facts, achievements, names, dates, locations, motivations, or outcomes. Do not mention being an AI. If the user tells their story in first person, the rewrite MUST remain in first person. Follow the submitted story's tense unless correcting an obvious grammatical error requires a minimal change.

Return valid JSON only, with exactly one key: output. The output value must be a polished, self-contained clear English rewrite in one or two paragraphs. Do not return any other keys.

${hasImage ? "The user supplied an image containing written text. Read only the text visible in that image, then create the rewrite." : `USER STORY:\n${story.trim()}`}`;

    const body = JSON.stringify({
      contents: [{ parts: hasImage ? [{ text: prompt }, { inlineData: { mimeType: image.mimeType, data: image.data } }] : [{ text: prompt }] }],
      generationConfig: { temperature: 0.2, responseMimeType: "application/json" },
    });

    for (const model of GEMINI_MODELS) {
      const remaining = Math.floor(deadline - performance.now());
      if (remaining <= 0) break;
      const signal = AbortSignal.timeout(Math.min(ATTEMPT_TIMEOUT_MS, remaining));
      try {
        const geminiResponse = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
          body,
          signal,
        });
        if (!geminiResponse.ok) {
          void geminiResponse.body?.cancel().catch(() => undefined);
          console.error("Gemini error", { model, status: geminiResponse.status });
          if (geminiResponse.status === 503 || geminiResponse.status === 504) continue;
          return Response.json({ error: "Bridge could not create a version right now. Please try again." }, { status: 502 });
        }
        const geminiData = await geminiResponse.json();
        const text = geminiData.candidates?.[0]?.content?.parts?.map((part) => part.text || "").join("");
        const result = JSON.parse(text);
        if (typeof result.output !== "string") throw new Error("Unexpected Gemini response format");
        return Response.json({ output: result.output });
      } catch (error) {
        if (!signal.aborted) throw error;
        console.error("Gemini request timed out", { model });
      }
    }
    return Response.json({ error: BUSY_MESSAGE }, { status: 503 });
  } catch {
    console.error("Story generation failed");
    return Response.json({ error: "Bridge could not understand that response. Please try again." }, { status: 500 });
  }
};
