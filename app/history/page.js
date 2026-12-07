import BackLink from "../back-link";
import HistoryTable from "../history-table";
import { allResults, groupByTest, AREA_ORDER, PRIORITY_TESTS, COMMON_TESTS } from "@/lib/results";
import { displayValue, unitText, majorityUnit, plotNumber, isOutOfRange, formatDate } from "@/lib/units";

export const dynamic = "force-dynamic";

// Experimental: one table of the common tests across the last five
// checkups, newest first, each with a small graph that opens a large one.
// Orange only by the range printed on each report (show-not-judge).
export default async function HistoryPage() {
  const tests = groupByTest(await allResults()).filter((t) => COMMON_TESTS.includes(t.standard_name));

  // The five most recent checkup dates where several common tests were done
  const perDate = new Map();
  for (const t of tests)
    for (const r of t.readings)
      if (r.reportDate && r.number != null) perDate.set(r.reportDate, (perDate.get(r.reportDate) || 0) + 1);
  const dates = [...perDate].filter(([, n]) => n >= 3).map(([d]) => d).sort().reverse().slice(0, 5);

  const order = (t) => {
    const a = AREA_ORDER.indexOf(t.body_area);
    const p = PRIORITY_TESTS.indexOf(t.standard_name);
    return [(a === -1 ? 99 : a), (p === -1 ? 99 : p), COMMON_TESTS.indexOf(t.standard_name)];
  };
  const rows = tests
    .map((t) => {
      const unit = majorityUnit(t.readings);
      const cells = dates.map((d) => {
        const r = t.readings.find((x) => x.reportDate === d);
        if (!r) return null;
        const other = unitText(r) && unitText(r) !== unit ? unitText(r) : null;
        return { value: displayValue(r), plot: plotNumber(r, unit), out: isOutOfRange(r), other, range: r.range_as_printed || null, low: r.range_low ?? null, high: r.range_high ?? null };
      });
      const ranged = cells.filter((c) => c && (c.low != null || c.high != null));
      // A range line only when every report printed the same plain range
      const same = ranged.length > 0 && ranged.every((c) => c.low === ranged[0].low && c.high === ranged[0].high);
      return {
        name: t.standard_name,
        area: t.body_area,
        unit: unit || "",
        range: cells.find((c) => c?.range)?.range || null,
        low: same ? ranged[0].low : null,
        high: same ? ranged[0].high : null,
        cells,
        sort: order(t),
      };
    })
    .filter((row) => row.cells.filter((c) => c?.plot != null).length >= 2)
    .sort((a, b) => a.sort[0] - b.sort[0] || a.sort[1] - b.sort[1] || a.sort[2] - b.sort[2])
    .map(({ sort, ...row }) => row);

  return (
    <div className="page history-page">
      <div className="top-bar">
        <BackLink href="/tests">← My tests</BackLink>
      </div>
      <h1>Checkup summary</h1>
      {rows.length === 0 ? (
        <p className="small" style={{ marginTop: 8 }}>
          This fills in once your common tests have results from two or more checkups.
        </p>
      ) : (
        <>
          <p className="history-meta">
            {dates.length} checkups · {formatDate(dates[dates.length - 1]).replace(/^\d+ /, "")} to{" "}
            {formatDate(dates[0]).replace(/^\d+ /, "")}
          </p>
          <HistoryTable dates={dates} rows={rows} latest={formatDate(dates[0])} />
        </>
      )}
      <p className="footer-note">
        Orange means that result was outside the range printed on its report. This app keeps your
        reports in one place. It doesn&apos;t give medical advice.
      </p>
    </div>
  );
}
