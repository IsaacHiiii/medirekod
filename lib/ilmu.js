import { PROMPT, mergePages } from "./merge";

const BASE_URL = "https://api.ilmu.ai/v1";
const MODEL = process.env.ILMU_VISION_MODEL || "ilmu-vision-v1.3";

// One ILMU vision call per page (READING.md). Returns the page JSON or throws.
export async function readPage(imageDataUrl) {
  const response = await fetch(`${BASE_URL}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.ILMU_API_KEY}`,
    },
    body: JSON.stringify({
      model: MODEL,
      messages: [
        { role: "system", content: PROMPT },
        {
          role: "user",
          content: [
            { type: "text", text: "Read this page. Return only the JSON." },
            { type: "image_url", image_url: { url: imageDataUrl } },
          ],
        },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(`ILMU API returned ${response.status}`);
  }

  const data = await response.json();
  const text = data.choices?.[0]?.message?.content;
  const json = parseJson(text);
  if (!json || !json.report || !Array.isArray(json.results)) {
    throw new Error("The model's answer wasn't in the expected JSON shape.");
  }
  return json;
}

// The vision model has no JSON mode, so strip code fences and take the first
// balanced JSON object in the text.
function parseJson(text) {
  if (typeof text !== "string") return null;
  let t = text.trim();
  if (t.startsWith("```")) {
    t = t.replace(/^```[a-zA-Z]*\n?/, "").replace(/```\n?$/, "").trim();
  }
  const start = t.indexOf("{");
  if (start === -1) return null;
  let depth = 0;
  for (let i = start; i < t.length; i++) {
    if (t[i] === "{") depth++;
    else if (t[i] === "}") {
      depth--;
      if (depth === 0) {
        try {
          return JSON.parse(t.slice(start, i + 1));
        } catch {
          return null;
        }
      }
    }
  }
  return null;
}

export { mergePages };
