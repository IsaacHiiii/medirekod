import fs from "fs/promises";
import path from "path";
import { typedNumber } from "@/lib/units";

const REPORTS_DIR = "private/reports";

// POST /api/confirm-value — the person checked the paper for a flagged
// value. action "blank": the paper shows no value (test not done) — record
// the verification, stop flagging it. action "value": they typed what the
// paper actually says.
export async function POST(request) {
  try {
    const { id, resultIndex, action, value } = await request.json();
    if (!/^\d+$/.test(id) || typeof resultIndex !== "number") {
      return Response.json({ error: "Bad request" }, { status: 400 });
    }
    const file = path.join(process.cwd(), REPORTS_DIR, id, "report.json");
    const report = JSON.parse(await fs.readFile(file, "utf8"));
    const result = report.results[resultIndex];
    if (!result) return Response.json({ error: "No such result" }, { status: 404 });

    if (action === "ok") {
      // The person compared it with the paper: the value as read is right
      result.confident = true;
      result.verified_by_person = true;
    } else if (action === "blank") {
      // Verified against the paper: no value printed. 'not done', not missing.
      result.value_as_printed = "not done";
      result.number = null;
      result.symbol = null;
      result.confident = true;
      result.verified_by_person = true;
    } else if (action === "value") {
      if (!value || !String(value).trim()) {
        return Response.json({ error: "No value was given" }, { status: 400 });
      }
      result.value_as_printed = String(value).trim();
      result.number = typedNumber(value);
      result.confident = true;
      result.verified_by_person = true;
    } else {
      return Response.json({ error: "Unknown action" }, { status: 400 });
    }

    await fs.writeFile(file, JSON.stringify(report, null, 2));
    return Response.json({ ok: true });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
