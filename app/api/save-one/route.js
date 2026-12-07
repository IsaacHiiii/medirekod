import { saveChecked } from "@/lib/checks";
import { mergePages } from "@/lib/merge";
import { listReports, loadReport } from "@/lib/store";
import { loadId } from "@/lib/id";

// Reading and checking a page can take a minute; Vercel's free plan allows
// up to 300 s when a route asks for it
export const maxDuration = 300;

// POST /api/save-one — save ONE completed report (its pages and readings)
// as soon as it's finished. Returns { saved }, { duplicate }, { nameCheck },
// or { skipped: true } for pages with nothing on them. `confirm: true`
// overrides a duplicate or name check after the person answered.
// Called by the reading loop each time a new report's pages complete, so a
// failure later never loses what was already saved.
export async function POST(request) {
  try {
    const { jsons, pages, confirm, answeredNames, declinedDupes } =
      await request.json();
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
    // Spellings the person already said are the same person earlier in this
    // upload: a later report using only those spellings isn't asked again
    // (each report may print a different pair of the same spellings)
    const answered = new Set((answeredNames || []).flat().map((n) => nameKey(n)));
    const alreadyAnswered = [...names.keys()].every((k) => answered.has(k));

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

    // Duplicate check against already-saved reports. Catches three real
    // shapes of duplication (all seen in the father's pile):
    //   1. Same report re-uploaded: same provider + date + same test values.
    //   2. Same blood draw printed by two labs a day apart: identical values
    //      even though provider and date differ.
    //   3. A summary page of a full report already saved: its values are a
    //      subset with identical numbers.
    for (const id of await listReports()) {
      let r;
      try {
        r = await loadReport(id);
      } catch {
        continue;
      }
      const days = dateGap(r.report?.date, merged.report.date);
      if (days == null || days > 1) continue; // duplicates are same day or adjacent days

      const valueMatch = valueOverlap(
        r.results || [],
        merged.results || []
      );
      // Signature of this duplicate, for per-pile memory
      const dupeSig = `${merged.report.provider}|${merged.report.date_as_printed || merged.report.date}|${merged.results.length}`;
      const alreadyDeclined = (declinedDupes || []).includes(dupeSig);
      if (valueMatch.isDuplicate && !confirm && !alreadyDeclined) {
        return Response.json({
          duplicate: {
            id,
            date: merged.report.date_as_printed || merged.report.date,
            provider: merged.report.provider,
            count: merged.results.length,
            reason: valueMatch.reason,
          },
          droppedPages,
        });
      }
    }

    const id = await saveChecked(merged, keptPages);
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

// Days between two YYYY-MM-DD dates, null when either is missing/invalid
function dateGap(a, b) {
  if (!a || !b) return null;
  const ta = Date.parse(a);
  const tb = Date.parse(b);
  if (isNaN(ta) || isNaN(tb)) return null;
  return Math.abs(ta - tb) / 86400000;
}

// Do two result lists describe the same blood draw? Compares VALUES with
// exact unit conversion, not just test names. Returns { isDuplicate, reason }.
function valueOverlap(savedResults, newResults) {
  if (savedResults.length === 0 || newResults.length === 0) {
    return { isDuplicate: false };
  }
  const saved = new Map(
    savedResults.map((x) => [x.standard_name, x])
  );
  const { plotNumber, normaliseUnit } = require("@/lib/units");
  let shared = 0;
  let identical = 0;
  for (const x of newResults) {
    const s = saved.get(x.standard_name);
    if (!s) continue;
    shared++;
    if (valuesEqual(s, x, plotNumber, normaliseUnit)) identical++;
  }
  if (shared < 3) return { isDuplicate: false }; // too little overlap to judge

  const newShare = shared / newResults.length;
  const identicalShare = identical / shared;

  // The same blood draw: overlapping tests, nearly all values equal
  if (newShare >= 0.8 && identicalShare >= 0.85) {
    return {
      isDuplicate: true,
      reason: `the same results are already saved (${identical} of ${shared} shared tests have the same values)`,
    };
  }
  // A summary page of a full report: everything it has is inside the saved
  // report with identical values
  if (newShare >= 0.7 && identicalShare === 1 && shared >= 5) {
    return {
      isDuplicate: true,
      reason: `all its results are already inside a saved report with the same values`,
    };
  }
  return { isDuplicate: false };
}

// Two readings equal: identical printed values, or equal after exact unit
// conversion with lab-rounding tolerance (two printings of one measurement
// round differently: 129 mg/dL and 3.4 mmol/L are the same value).
function valuesEqual(a, b, plotNumber, normaliseUnit) {
  if (a.number != null && b.number != null) {
    const ua = normaliseUnit(a);
    const ub = normaliseUnit(b);
    if (ua === ub) {
      return Math.abs(a.number - b.number) < 1e-9;
    }
    // convert b into a's unit and compare with rounding tolerance
    const converted = plotNumber(b, ua);
    if (converted != null) {
      return Math.abs(a.number - converted) <= Math.max(0.5, a.number * 0.02);
    }
  }
  return String(a.value_as_printed).trim() === String(b.value_as_printed).trim();
}
