import fs from "fs/promises";
import path from "path";
import { isBlank, dropUnrangedTwins } from "./merge";
import { typedNumber } from "./units.js";

const DATA_DIR = path.join(process.cwd(), "private");
const REPORTS_DIR = path.join(DATA_DIR, "reports");

// Saved on the laptop only: private/ is gitignored, never uploaded anywhere.
// report.json holds the merged reading; page-<n>.jpg holds each original page.
export async function saveReport(merged, pages) {
  const id = String(Date.now());
  const dir = path.join(REPORTS_DIR, id);
  await fs.mkdir(dir, { recursive: true });

  await Promise.all(
    pages.map((dataUrl, i) => {
      const base64 = dataUrl.split(",")[1];
      return fs.writeFile(path.join(dir, `page-${i + 1}.jpg`), base64, "base64");
    })
  );
  await fs.writeFile(path.join(dir, "report.json"), JSON.stringify(merged, null, 2));
  return id;
}

export async function loadReport(id) {
  if (!/^\d+$/.test(id)) throw new Error("Bad report id");
  const file = path.join(REPORTS_DIR, id, "report.json");
  const r = JSON.parse(await fs.readFile(file, "utf8"));
  // Reports saved before mergePages learned this: a lab page with results and
  // no lines of its own is part of this report, not another report
  r.others = (r.others || []).filter(
    (o) => o.key_lines?.length || !(r.results || []).some((x) => x.page === o.page)
  );
  // Saved before mergePages dropped blank lines (tests printed but not done)
  r.results = dropUnrangedTwins((r.results || []).filter((x) => !isBlank(x)));
  // A plain printed number the reading left without one (">60") still graphs
  for (const x of r.results) x.number ??= typedNumber(x.value_as_printed);
  return r;
}

export async function listReports() {
  try {
    const entries = await fs.readdir(REPORTS_DIR, { withFileTypes: true });
    return entries.filter((e) => e.isDirectory()).map((e) => e.name);
  } catch {
    return [];
  }
}

export async function deleteReport(id) {
  if (!/^\d+$/.test(id)) throw new Error("Bad report id");
  await fs.rm(path.join(REPORTS_DIR, id), { recursive: true, force: true });
}

// How many page pictures a report has (not only the pages with results)
export async function pageCount(id) {
  if (!/^\d+$/.test(id)) throw new Error("Bad report id");
  const files = await fs.readdir(path.join(REPORTS_DIR, id));
  return files.filter((f) => /^page-\d+\.jpg$/.test(f)).length;
}
