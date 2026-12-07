import { allResults, testIdentity } from "./results.js";
import { normaliseUnit, formatDate } from "./units.js";
import { saveReport } from "./store.js";

// Checks on a reading before it is saved. They never change a value and say
// nothing about health: a row that fails one is marked for the person to
// check against the paper ("Check these" on My reports), with the reason.
export function checkResults(results, history, reportDate) {
  const out = results.map((r) => ({ ...r }));
  const mark = (r, reason) => {
    if (r.confident === false) return;
    r.confident = false;
    r.check_reason = reason;
  };

  // Earlier readings of each test, in the same unit, by test
  const past = new Map();
  for (const h of history) {
    if (h.number == null) continue;
    const key = `${testIdentity(h).key}|${normaliseUnit(h)}`;
    if (!past.has(key)) past.set(key, []);
    past.get(key).push(h.number);
  }

  for (const r of out) {
    if (r.number == null) continue;
    // 1. The saved number must be in the printed text
    const printed = (String(r.value_as_printed ?? "").replace(/(\d),(\d{3})/g, "$1$2").match(/-?\d+(?:\.\d+)?/g) || []).map(Number);
    if (!printed.includes(r.number)) {
      mark(r, "The number saved isn't in the printed text. Check it against the paper.");
      continue;
    }
    // 2. A printed H/L flag and the printed range must agree
    const inside =
      (r.range_low == null || r.number >= r.range_low) && (r.range_high == null || r.number <= r.range_high);
    if (r.flag && (r.range_low != null || r.range_high != null) && inside && /^[HL]$/.test(r.flag)) {
      mark(r, "The flag and the range don't agree. Check both against the paper.");
      continue;
    }
    // 3. Ten times bigger or smaller than every earlier reading: usually a
    // decimal point or unit read wrong
    const prev = past.get(`${testIdentity(r).key}|${normaliseUnit(r)}`) || [];
    if (prev.length >= 2 && r.number !== 0) {
      const sorted = [...prev].sort((a, b) => a - b);
      const mid = sorted[Math.floor(sorted.length / 2)];
      const ratio = Math.abs(r.number / mid);
      if (mid !== 0 && (ratio >= 8 || ratio <= 1 / 8)) {
        mark(r, "Very different in size from this test's other results. Check the decimal point and unit against the paper.");
      }
    }
  }

  // 4. A page whose numbers are the same as an earlier report's is usually a
  // summary or trend table of past years, not this visit's results
  const byPage = new Map();
  for (const r of out) {
    if (r.number == null) continue;
    if (!byPage.has(r.page)) byPage.set(r.page, []);
    byPage.get(r.page).push(r);
  }
  const reports = new Map();
  for (const h of history) {
    if (!h.reportId || h.reportDate === reportDate) continue;
    if (!reports.has(h.reportId)) reports.set(h.reportId, { date: h.reportDate, values: new Set() });
    reports.get(h.reportId).values.add(`${testIdentity(h).key}|${String(h.value_as_printed).trim()}`);
  }
  // Small numbers (pH 6.5, 0 cells) repeat by chance: decide on numbers with
  // 3+ digits (177, 0.84, 6.02), then mark every matching row on that page
  const distinctive = (r) => String(Math.abs(r.number)).replace(/^0\.0*|\./g, "").length >= 3;
  for (const rows of byPage.values()) {
    const telling = rows.filter(distinctive);
    if (telling.length < 4) continue;
    for (const { date, values } of reports.values()) {
      const has = (r) => values.has(`${testIdentity(r).key}|${String(r.value_as_printed).trim()}`);
      const same = rows.filter(has);
      if (telling.filter(has).length / telling.length >= 0.8) {
        for (const r of same) {
          mark(r, `Same numbers as the ${formatDate(date)} report. Check this page isn't a summary of past results.`);
        }
        break;
      }
    }
  }
  return out;
}

// Save a merged report after the checks, against everything already saved
export async function saveChecked(merged, pages) {
  merged.results = checkResults(merged.results, await allResults(), merged.report?.date);
  return saveReport(merged, pages);
}
