/** Best-effort cleanup when browser polling times out or the user leaves the flow. */
export default async (request) => {
  if (request.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const apiKey = process.env.GEMINI_API_KEY;
  try {
    const { fileName } = await request.json();
    if (apiKey && typeof fileName === "string" && /^files\/[a-z0-9-]+$/.test(fileName)) {
      await fetch(`https://generativelanguage.googleapis.com/v1beta/${fileName}`, { method: "DELETE", headers: { "x-goog-api-key": apiKey } });
    }
  } catch { /* cleanup is intentionally best effort */ }
  return Response.json({ ok: true });
};
