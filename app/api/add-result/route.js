import fs from "fs/promises";
import path from "path";
import { pageCount } from "@/lib/store";
import { typedNumber, typedRange } from "@/lib/units";

const REPORTS_DIR = "private/reports";

// POST /api/add-result — the person adds a row the AI skipped, typed from the
// paper. Marked added_by_person so it is always shown as theirs.
export async function POST(request) {
  try {
    const { id, name, value, unit, range, flag, page, heading } = await request.json();
    const clean = (s) => String(s ?? "").trim();
    if (!/^\d+$/.test(id) || !clean(name) || !clean(value)) {
      return Response.json({ error: "Type the test name and the result" }, { status: 400 });
    }
    const pages = await pageCount(id);
    if (!Number.isInteger(page) || page < 1 || page > pages) {
      return Response.json({ error: "Pick a page of this report" }, { status: 400 });
    }

    const file = path.join(process.cwd(), REPORTS_DIR, id, "report.json");
    const report = JSON.parse(await fs.readFile(file, "utf8"));
    // Same heading as a row already read under it, so it groups with them
    // (urine white cells stay with urine, not the blood count)
    const near = report.results.find((r) => (r.section_as_printed || r.body_area) === heading);
    const f = clean(flag).toUpperCase();

    report.results.push({
      standard_name: clean(name),
      name_as_printed: clean(name),
      value_as_printed: clean(value),
      number: typedNumber(value),
      unit_as_printed: clean(unit) || null,
      range_as_printed: clean(range) || null,
      ...typedRange(range),
      flag: ["H", "L", "*"].includes(f) ? f : null,
      body_area: near?.body_area ?? null,
      section_as_printed: near?.section_as_printed ?? null,
      confident: true,
      added_by_person: true,
      page,
      index: report.results.length,
    });

    await fs.writeFile(file, JSON.stringify(report, null, 2));
    return Response.json({ ok: true });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
