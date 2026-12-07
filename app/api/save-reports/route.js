import { saveChecked } from "@/lib/checks";
import { mergePages, splitPageIndexes } from "@/lib/merge";
import { listReports, loadReport, deleteReport } from "@/lib/store";

// POST /api/save-reports — body: { pages, jsons, confirmDuplicates?,
// confirmNames?: true }. Checks each new report against saved ones (same
// date + provider + mostly the same tests). Without confirmDuplicates,
// duplicates are returned as "duplicates" and nothing is written for them.
// Pages printing different patient names are flagged in "names" unless
// confirmNames is set: the person decides, the app never judges.
export async function POST(request) {
  try {
    const { pages, jsons, confirmDuplicates, confirmNames } = await request.json();
    if (!Array.isArray(pages) || !Array.isArray(jsons) || pages.length === 0) {
      return Response.json({ error: "Nothing was sent to save." });
    }

    // Name check: the distinct patient names printed across these pages,
    // with the page numbers each appears on. Only names actually printed
    // count; a page printing none never blocks anything.
    const nameMap = new Map();
    jsons.forEach((pj, i) => {
      const n = pj?.report?.patient?.name;
      if (n == null || String(n).trim() === "") return;
      const key = String(n).trim();
      if (!nameMap.has(key)) nameMap.set(key, []);
      nameMap.get(key).push(i + 1);
    });
    const names = [...nameMap.entries()].map(([name, pagesList]) => ({
      name,
      pages: pagesList,
    }));

    if (names.length > 1 && !confirmNames) {
      // Also compare against the name saved in My ID, when there is one
      const { loadId } = await import("@/lib/id");
      const profile = await loadId();
      const idName = profile?.name?.trim() || null;
      return Response.json({
        names,
        idName,
        saved: [],
        skipped: [],
        duplicates: [],
      });
    }

    // Saved reports to compare against (id -> small summary)
    const savedSummaries = [];
    for (const id of await listReports()) {
      try {
        const r = await loadReport(id);
        savedSummaries.push({
          id,
          date: r.report?.date || null,
          provider: r.report?.provider || null,
          tests: new Set((r.results || []).map((x) => x.standard_name)),
        });
      } catch {
        // unreadable entries can't be compared; leave them alone
      }
    }

    const saved = [];
    const skipped = [];
    const duplicates = [];

    for (const idx of splitPageIndexes(jsons)) {
      // Guard, per page: a page with no date, no results and no key lines is
      // not a medical report (a photo, a blank page). Drop it rather than
      // saving an empty entry — even mid-group, where the date-split alone
      // would keep it.
      const kept = idx.filter(
        (i) =>
          jsons[i].report?.date != null ||
          (jsons[i].results || []).length > 0 ||
          (jsons[i].report?.key_lines || []).length > 0
      );
      const dropped = idx.filter((i) => !kept.includes(i));
      if (dropped.length > 0) skipped.push(dropped.map((i) => i + 1));
      if (kept.length === 0) continue;

      const groupJsons = kept.map((i) => jsons[i]);
      const merged = mergePages(
        groupJsons,
        kept.map((i) => pages[i])
      );

      const dupe = savedSummaries.find(
        (s) =>
          s.date != null &&
          s.date === merged.report.date &&
          (s.provider || "") === (merged.report.provider || "") &&
          sameTests(s.tests, (merged.results || []).map((x) => x.standard_name))
      );

      if (dupe && !confirmDuplicates) {
        duplicates.push({
          id: dupe.id,
          date: merged.report.date_as_printed || merged.report.date,
          provider: merged.report.provider,
          count: merged.results.length,
        });
        continue; // not saved yet — the person decides
      }

      merged.id = await saveChecked(
        merged,
        kept.map((i) => pages[i])
      );
      savedSummaries.push({
        id: merged.id,
        date: merged.report.date || null,
        provider: merged.report.provider || null,
        tests: new Set((merged.results || []).map((x) => x.standard_name)),
      });
      saved.push({ id: merged.id, date: merged.report.date, count: merged.results.length });
    }
    return Response.json({ saved, skipped, duplicates });
  } catch (error) {
    return Response.json({ error: error.message });
  }
}

// Two test lists count as the same report when they overlap heavily: every
// test in the shorter list appears in the longer one, and the longer one is
// at most twice as long (partial upload of the same report still matches).
function sameTests(a, b) {
  if (a.size === 0 && b.length === 0) return true;
  if (a.size === 0 || b.length === 0) return false;
  const [short, long] = a.size <= b.length ? [a, b] : [new Set(b), [...a]];
  const inLong = long.filter((t) => (short instanceof Set ? short.has(t) : short.includes(t)));
  const shortSize = short instanceof Set ? short.size : short.length;
  return (
    inLong.length === shortSize && long.length <= shortSize * 2
  );
}

// POST alternative: DELETE isn't body-friendly, so removal of a confirmed
// duplicate's *old copy* is a separate action, kept for stage 2's delete UI.
export async function DELETE(request) {
  try {
    const { id } = await request.json();
    if (!/^\d+$/.test(id)) return Response.json({ error: "Bad id" }, { status: 400 });
    await deleteReport(id);
    return Response.json({ ok: true });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
