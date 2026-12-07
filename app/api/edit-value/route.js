import fs from "fs/promises";
import path from "path";
import { typedNumber } from "@/lib/units";

const REPORTS_DIR = "private/reports";

// POST /api/edit-value — the person corrects a value they checked against
// the paper. The original AI reading is kept in `original_value` so the
// correction is always visible.
export async function POST(request) {
  try {
    const { id, resultIndex, value, unit, flag } = await request.json();
    if (!/^\d+$/.test(id) || typeof resultIndex !== "number") {
      return Response.json({ error: "Bad request" }, { status: 400 });
    }
    const file = path.join(process.cwd(), REPORTS_DIR, id, "report.json");
    const report = JSON.parse(await fs.readFile(file, "utf8"));
    const result = report.results[resultIndex];
    if (!result) return Response.json({ error: "No such result" }, { status: 404 });

    if (value != null && !String(value).trim()) {
      return Response.json({ error: "Value can't be empty" }, { status: 400 });
    }

    // Keep the first original, so repeated edits don't overwrite it
    if (result.original_value == null) {
      result.original_value = {
        value_as_printed: result.value_as_printed,
        unit_as_printed: result.unit_as_printed,
        flag: result.flag,
      };
    }

    if (value != null) {
      result.value_as_printed = String(value).trim();
      result.number = typedNumber(value);
    }
    if (unit != null) result.unit_as_printed = String(unit).trim() || null;
    if (flag != null) result.flag = ["H", "L", "*"].includes(String(flag).trim().toUpperCase()) ? String(flag).trim().toUpperCase() : null;

    result.confident = true;
    result.corrected_by_person = true;

    await fs.writeFile(file, JSON.stringify(report, null, 2));
    return Response.json({ ok: true });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
