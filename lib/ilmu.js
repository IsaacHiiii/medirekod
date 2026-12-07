import { PROMPT, mergePages } from "./merge";

const BASE_URL = "https://api.ilmu.ai/v1";
const MODEL = process.env.ILMU_VISION_MODEL || "ilmu-vision-v1.3";

// One ILMU vision call per page (READING.md). Returns the page JSON or throws.
// One vision call: the instructions, a short ask, and the page image
async function askModel(system, text, imageDataUrl) {
  const response = await fetch(`${BASE_URL}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.ILMU_API_KEY}`,
    },
    body: JSON.stringify({
      model: MODEL,
      messages: [
        { role: "system", content: system },
        {
          role: "user",
          content: [
            { type: "text", text },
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
  return parseJson(data.choices?.[0]?.message?.content);
}

// One ILMU vision call per page (READING.md). Returns the page JSON or throws.
export async function readPage(imageDataUrl) {
  const json = await askModel(PROMPT, "Read this page. Return only the JSON.", imageDataUrl);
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

// Second reading (READING.md, "Checking a reading"): the same page with the
// rows the first reading found. A row the second reading doesn't confirm
// word for word is marked for the person to check against the paper.
const VERIFY = `You check another reader's work on one page of a medical report. You get the page, the date of this visit, and a numbered list of rows that were read from it.

For each row, find where this page prints that test and that value, and answer with "source":
- "result line": a lab table, examination finding or measurement list giving this visit's result
- "several dates": a table or list that compares results from more than one date (for example "The trend of your results over the years")
- "comment": a doctor's comment, summary, explanation or reference table
- "not found": the page doesn't print this test with exactly this value

Answer "ok": true only when the source is "result line" and the page prints exactly that value: the same digits, decimal point, words and unit. If the page prints several dates, the value must belong to this visit's date.

Do not interpret, judge or explain the results. Return only JSON: {"rows":[{"n":1,"source":"result line","ok":true}]} with one entry for every row.`;

export async function verifyPage(imageDataUrl, json) {
  const rows = json.results || [];
  if (rows.length === 0) return json;
  // One question per printed line: "120/70" gives two rows (BP systolic and
  // diastolic) but is one line on the paper
  const lineOf = (r) => `${r.name_as_printed}: ${r.value_as_printed ?? ""}${r.unit_as_printed ? " " + r.unit_as_printed : ""}`;
  const lines = [...new Set(rows.map(lineOf))];
  const list = lines.map((line, i) => `${i + 1}. ${line}`).join("\n");
  let answer = null;
  for (let attempt = 0; attempt < 2 && !Array.isArray(answer?.rows); attempt++) {
    try {
      answer = await askModel(
        VERIFY,
        `This visit's date: ${json.report?.date_as_printed || json.report?.date || "not printed"}\n\nRows read from this page:\n${list}\n\nReturn only the JSON.`,
        imageDataUrl
      );
    } catch {
      answer = null;
    }
  }
  const ok = new Set(
    (answer?.rows || []).filter((x) => x?.ok === true && x?.source === "result line").map((x) => Number(x.n))
  );
  rows.forEach((r) => {
    if (r.confident === false || ok.has(lines.indexOf(lineOf(r)) + 1)) return;
    r.confident = false;
    r.check_reason = answer
      ? "A second reading didn't confirm this value. Check it against the paper."
      : "This page couldn't be double-checked. Check its values against the paper.";
  });
  return json;
}

export { mergePages };
