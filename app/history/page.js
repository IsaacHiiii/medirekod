import Link from "next/link";
import TabBar from "../TabBar";
import BackLink from "../back-link";
import SmallTrend from "../small-trend";
import OutMark from "../out-mark";
import HistoryScroll from "../history-scroll";
import { allResults, groupByTest, PRIORITY_TESTS, AREA_ORDER, isMainTest } from "@/lib/results";
import { displayValue, unitText, rangeLabel, formatDate, isOutOfRange } from "@/lib/units";

export const dynamic = "force-dynamic";

// Historical report summary: one table, a column per report date (oldest on
// the left, newest on the right, like a lab's cumulative report), a row per
// test under its section. The test column stays put while the dates slide.
export default async function HistoryPage() {
  const rank = (t) => {
    const i = PRIORITY_TESTS.indexOf(t.standard_name);
    return i === -1 ? 999 : i;
  };
  const tests = groupByTest(await allResults())
    .filter(isMainTest)
    .sort((a, b) => rank(a) - rank(b));
  const areas = new Map();
  for (const t of tests) {
    if (!areas.has(t.body_area)) areas.set(t.body_area, []);
    areas.get(t.body_area).push(t);
  }
  const at = (a) => (AREA_ORDER.includes(a) ? AREA_ORDER.indexOf(a) : 999);
  const sections = [...areas.entries()].sort((a, b) => at(a[0]) - at(b[0]));
  // The same columns in every section, so each date lines up top to bottom
  const dates = [...new Set(tests.flatMap((t) => t.readings.map((r) => r.reportDate).filter(Boolean)))].sort();

  return (
    <div className="page wide">
      <BackLink href="/tests">← My tests</BackLink>
      <h1 style={{ marginTop: 8 }}>Historical report summary</h1>
      <p style={{ marginTop: 4 }}>Each column is one report, newest on the right. Tap a test to see its graph.</p>
      <p className="small" style={{ marginTop: 4 }}>
        <span className="out-of-range" style={{ fontWeight: 700 }}>Orange</span> means outside the range printed on
        that report.
      </p>

      {sections.length === 0 ? (
        <p className="small" style={{ marginTop: 24 }}>Nothing saved yet. Add a report first.</p>
      ) : (
        <HistoryScroll>
          <table className="history">
            {sections.map(([area, list]) => (
              <tbody key={area}>
                <tr className="history-head">
                  <th scope="colgroup">{area}</th>
                  {dates.map((d) => {
                    const f = formatDate(d) || d;
                    const cut = f.lastIndexOf(" ");
                    return (
                      <th scope="col" key={d}>
                        <span style={{ whiteSpace: "nowrap" }}>{f.slice(0, cut)}</span>
                        <br />
                        {f.slice(cut + 1)}
                      </th>
                    );
                  })}
                  <th scope="col">Graph</th>
                </tr>
                {list.map((t) => {
                  const byDate = new Map(t.readings.map((r) => [r.reportDate, r]));
                  const last = t.readings[t.readings.length - 1];
                  const ranged = [...t.readings].reverse().find((r) => r.range_as_printed);
                  const href = `/tests/${encodeURIComponent(t.standard_name)}`;
                  return (
                    <tr key={t.standard_name}>
                      <th scope="row">
                        <Link href={href} className="history-name">
                          <strong>{t.standard_name}</strong>
                          {unitText(last) && <span className="small">{unitText(last)}</span>}
                          {ranged && <span className="small">{rangeLabel(ranged.range_as_printed)}</span>}
                        </Link>
                      </th>
                      {dates.map((d) => {
                        const r = byDate.get(d);
                        if (!r)
                          return (
                            <td key={d} className="history-none">
                              <span aria-hidden="true">–</span>
                              <span className="sr-only">not tested</span>
                            </td>
                          );
                        const out = isOutOfRange(r);
                        // A report that printed another unit says so in its cell
                        const unit = r.number != null && unitText(r) !== unitText(last) ? unitText(r) : null;
                        return (
                          <td key={d} className={out ? "out-of-range" : undefined}>
                            {displayValue(r)}
                            {unit && <span className="small history-unit">{unit}</span>}
                            {out && <OutMark />}
                          </td>
                        );
                      })}
                      <td className="history-graph">
                        {t.readings.filter((r) => r.number != null).length >= 2 && (
                          // Same place as the name's link: kept out of the tab order
                          <Link href={href} tabIndex={-1} aria-hidden="true">
                            <SmallTrend readings={t.readings} height={48} axis={false} />
                          </Link>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            ))}
          </table>
        </HistoryScroll>
      )}

      <p className="footer-note">
        Tests with one result so far are on My tests. This app keeps your reports in one place. It doesn&apos;t give medical advice.
      </p>
      <TabBar active="tests" />
    </div>
  );
}
