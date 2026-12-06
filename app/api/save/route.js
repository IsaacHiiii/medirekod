import fs from "fs/promises";
import path from "path";

const REPORTS_DIR = "private/reports";

// POST /api/save — records one corrected value on the "Please check one
// number" screen ("No, change it"). The person's correction is final.
export async function POST(request) {
  try {
    const { id, resultIndex, value } = await request.json();
    if (!/^\d+$/.test(id) || typeof resultIndex !== "number") {
      return Response.json({ error: "Bad request" }, { status: 400 });
    }
    const file = path.join(process.cwd(), REPORTS_DIR, id, "report.json");
    const report = JSON.parse(await fs.readFile(file, "utf8"));
    const result = report.results[resultIndex];
    if (!result) return Response.json({ error: "No such result" }, { status: 404 });

    // Copy-as-printed still applies: keep the shape, replace the printed value.
    result.value_as_printed = value;
    result.number = Number(value) || null;
    result.symbol = /^([<>]=?)\s/.exec(value)?.[1] || null;
    result.confident = true;

    await fs.writeFile(file, JSON.stringify(report, null, 2));
    return Response.json({ ok: true });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
