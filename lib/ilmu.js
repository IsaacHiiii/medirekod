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
  // country conventions decide). Only swaps when the model's parse
  // provably CONTRADICTS a day-first reading of the printed text:
  // printed "06.08.2018" read as 2018-06-08 means the model took the
  // first number as the month. If the model's date already equals the
  // day-first reading, leave it alone — a same-value "swap" is what broke
  // the 2018 Doctor's Comments date (06.08 → wrongly flipped to June).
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
      const year = parsed[0];
      const dayFirst = `${year}-${String(b).padStart(2, "0")}-${String(a).padStart(2, "0")}`;
      // Day-first reading of the printed text is the truth in these
      // countries. Swap ONLY when the model disagrees with it.
      if (json.report.date !== dayFirst && b <= 12 && a <= 31) {
        // the model parsed month-first: its month is the printed day (a)
        const modelMonth = Number(parsed[1]);
        if (modelMonth === a) {
          json.report.date = dayFirst;
        }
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
