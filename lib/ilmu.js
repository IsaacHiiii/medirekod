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
  // Date sanity guard for ambiguous numeric dates (both numbers ≤ 12, so
  // country conventions decide): when the provider is from a day-first
  // country (Malaysia, Singapore, Thailand, UK — the common case here) and
  // the model parsed it month-first, swap it. US providers are left alone.
  const printed = json.report.date_as_printed;
  if (
    printed &&
    /^\d{1,2}[/-]\d{1,2}[/-]\d{2,4}$/.test(printed.trim()) &&
    json.report.date
  ) {
    const [a, b] = printed.trim().split(/[/-]/).map(Number);
    const parsed = json.report.date.split("-"); // YYYY-MM-DD
    const provider = (json.report.provider || "").toUpperCase();
    const usProvider =
      provider.includes("USA") ||
      /\b(USA|UNITED STATES|AMERICA)\b/.test(provider);
    if (parsed.length === 3 && !usProvider) {
      const modelDay = Number(parsed[2]);
      const modelMonth = Number(parsed[1]);
      // The printed first number is the day (day-first country). If the
      // model took it as the month, day and month are swapped: fix it.
      if (modelDay === b && modelMonth === a && a <= 31 && b <= 12) {
        const year = parsed[0];
        const day = String(a).padStart(2, "0");
        const month = String(b).padStart(2, "0");
        json.report.date = `${year}-${month}-${day}`;
      }
    }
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
