// Supabase Edge Function — extract-report
// Reads a lab-report image with Gemini 2.5 Flash (vision + structured JSON output)
// and returns the lab values it can read. The Gemini key stays server-side here.
// The LLM only READS the report (fuzzy OCR + mapping); the low/normal/high verdict
// is computed deterministically on the client from lab_metrics ranges (not here).
//
// Deploy:  supabase functions deploy extract-report
// Secret:  supabase secrets set GEMINI_API_KEY=...

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(obj: unknown, status = 200): Response {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { ...cors, "content-type": "application/json" },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);

  const apiKey = Deno.env.get("GEMINI_API_KEY");
  if (!apiKey) return json({ error: "GEMINI_API_KEY not configured" }, 500);

  let payload: { imageBase64?: string; mimeType?: string; metrics?: { key: string; name: string; unit?: string }[] };
  try {
    payload = await req.json();
  } catch {
    return json({ error: "invalid JSON body" }, 400);
  }
  const { imageBase64, mimeType, metrics } = payload;
  if (!imageBase64) return json({ error: "imageBase64 is required" }, 400);

  const known = (metrics ?? [])
    .map((m) => `- ${m.key}: ${m.name}${m.unit ? ` (${m.unit})` : ""}`)
    .join("\n");

  const prompt = `You are reading a photo or scan of a medical lab report. Extract EVERY lab test result you can read from the image.

Return a JSON array. For each result, provide:
- "key": the matching canonical key from the list below if the test clearly corresponds to one of them, otherwise "unknown".
- "rawName": the test name exactly as printed on the report.
- "value": the numeric result exactly as printed, as a string (e.g. "10.4"). If the result is qualitative (e.g. "Negative", "Trace"), put that text here.
- "unit": the unit exactly as printed, or "" if none.

Canonical metrics (key: name):
${known || "(none provided)"}

Rules:
- Only include rows that have BOTH a test name and a value. Never invent or guess a value that is not visibly printed.
- Do not compute or judge whether a value is normal/abnormal — only transcribe what is printed.
- If the image is unreadable or contains no lab values, return [].`;

  const body = {
    contents: [{
      parts: [
        { inline_data: { mime_type: mimeType || "image/jpeg", data: imageBase64 } },
        { text: prompt },
      ],
    }],
    generationConfig: {
      temperature: 0,
      responseMimeType: "application/json",
      responseSchema: {
        type: "ARRAY",
        items: {
          type: "OBJECT",
          properties: {
            key: { type: "STRING" },
            rawName: { type: "STRING" },
            value: { type: "STRING" },
            unit: { type: "STRING" },
          },
          required: ["rawName", "value"],
        },
      },
    },
  };

  let res: Response;
  try {
    res = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",
      {
        method: "POST",
        headers: { "x-goog-api-key": apiKey, "content-type": "application/json" },
        body: JSON.stringify(body),
      },
    );
  } catch (e) {
    return json({ error: "network error calling Gemini: " + String(e) }, 502);
  }

  if (!res.ok) {
    return json({ error: "Gemini API error", detail: await res.text() }, 502);
  }

  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? "[]";
  let values: unknown[] = [];
  try {
    const parsed = JSON.parse(text);
    if (Array.isArray(parsed)) values = parsed;
  } catch {
    return json({ error: "Gemini returned non-JSON", raw: text }, 502);
  }

  return json({ values });
});
