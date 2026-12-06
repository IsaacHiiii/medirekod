import { mergePages } from "@/lib/merge";
import { saveReport, listReports, loadReport } from "@/lib/store";
import { loadId } from "@/lib/id";

// POST /api/save-one — save ONE completed report (its pages and readings)
// as soon as it's finished. Returns { saved }, { duplicate }, { nameCheck },
// or { skipped: true } for pages with nothing on them. `confirm: true`
// overrides a duplicate or name check after the person answered.
// Called by the reading loop each time a new report's pages complete, so a
// failure later never loses what was already saved.
export async function POST(request) {
  try {
    const { jsons, pages, confirm, answeredNames } = await request.json();
    if (!Array.isArray(jsons) || jsons.length === 0 || !Array.isArray(pages)) {
      return Response.json({ error: "Nothing was sent to save." });
    }

    // Guard, per page: nothing printed at all — not a medical report
    const kept = [];
    const droppedPages = [];
    jsons.forEach((pj, i) => {
      const hasSomething =
        pj?.report?.date != null ||
        (pj?.results || []).length > 0 ||
        (pj?.report?.key_lines || []).length > 0;
      if (hasSomething) kept.push(i);
      else droppedPages.push(i + 1);
    });
    if (kept.length === 0) {
      return Response.json({ skipped: true, droppedPages });
    }
    const keptJsons = kept.map((i) => jsons[i]);
    const keptPages = kept.map((i) => pages[i]);

    // Name check within this report: two names printed on its pages
    // Name check within this report: names that differ only by
    // capitalisation or a courtesy title (MR/MRS/DR) are the same name —
    // grouped, never asked. Bangkok prints "MR TAN AH KOW", Singapore
    // labs print "TAN AH KOW": same person.
    const TITLES = ["MR", "MRS", "MS", "DR", "DATUK", "DATO"];
    const nameKey = (n) =>
      String(n)
        .toUpperCase()
        .trim()
        .replace(/[^A-Z ]/g, "")
        .split(/\s+/)
        .filter((w) => !TITLES.includes(w))
        .join(" ");
    const names = new Map();
    jsons.forEach((pj, i) => {
      const n = pj?.report?.patient?.name;
      if (n == null || String(n).trim() === "") return;
      const key = nameKey(n);
      if (!names.has(key)) names.set(key, []);
      names.get(key).push(i + 1);
    });
    // Spelling pairs the person already answered "his too" earlier in this
    // upload: don't ask the same question twice
    const answeredKeys = (answeredNames || []).map((pair) =>
      pair.map((n) => nameKey(n)).sort().join("||")
    );
    const thisPairKey = [...names.keys()].sort().join("||");
    const alreadyAnswered = answeredKeys.includes(thisPairKey);

    if (names.size > 1 && !confirm && !alreadyAnswered) {
      const profile = await loadId();
      return Response.json({
        nameCheck: {
          names: [...names.entries()].map(([name, pagesList]) => ({
            name,
            pages: pagesList,
          })),
          idName: profile?.name?.trim() || null,
        },
        droppedPages,
      });
    }

    const merged = mergePages(keptJsons, keptPages);

    // Duplicate check against already-saved reports
    for (const id of await listReports()) {
      let r;
      try {
        r = await loadReport(id);
      } catch {
        continue;
      }
      const sameDate = r.report?.date != null && r.report.date === merged.report.date;
      const sameProvider =
        (r.report?.provider || "") === (merged.report.provider || "");
      const sameTests = sameTestSet(
        new Set((r.results || []).map((x) => x.standard_name)),
        (merged.results || []).map((x) => x.standard_name)
      );
      if (sameDate && sameProvider && sameTests && !confirm) {
        return Response.json({
          duplicate: {
            id,
            date: merged.report.date_as_printed || merged.report.date,
            provider: merged.report.provider,
            count: merged.results.length,
          },
          droppedPages,
        });
      }
    }

    const id = await saveReport(merged, keptPages);
    return Response.json({
      saved: { id, date: merged.report.date, count: merged.results.length },
      droppedPages,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}

// Two test lists count as the same report when they overlap heavily
// (same rule as the pile-level duplicate guard).
function sameTestSet(a, b) {
  if (a.size === 0 && b.length === 0) return true;
  if (a.size === 0 || b.length === 0) return false;
  const [short, long] = a.size <= b.length ? [a, b] : [new Set(b), [...a]];
  const inLong = long.filter((t) =>
    short instanceof Set ? short.has(t) : short.includes(t)
  );
  const shortSize = short instanceof Set ? short.size : short.length;
  return inLong.length === shortSize && long.length <= shortSize * 2;
}
