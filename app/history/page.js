import Link from "next/link";
import TabBar from "../TabBar";
import BackLink from "../back-link";
import SmallTrend from "../small-trend";
import OutMark from "../out-mark";
import { allResults, groupByTest, PRIORITY_TESTS, AREA_ORDER, isMainTest } from "@/lib/results";
import { displayValue, unitText, rangeLabel, formatDate, isOutOfRange } from "@/lib/units";

export const dynamic = "force-dynamic";

// Historical report summary: one table per section, a row per test, a
// column per report date (newest first), like a lab's cumulative report.
// The test column stays put while the dates scroll sideways.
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

  return (
    <div className="page">
      <BackLink href="/tests">← My tests</BackLink>
      <h1 style={{ marginTop: 8 }}>Historical report summary</h1>
      <p className="small" style={{ marginTop: 4 }}>
        Newest first. Slide a table sideways to see older reports. Tap a test to see its full graph.
      </p>

      {sections.length === 0 && (
        <p className="small" style={{ marginTop: 24 }}>Nothing saved yet. Add a report first.</p>
      )}

      {sections.map(([area, list]) => {
        const dates = [...new Set(list.flatMap((t) => t.readings.map((r) => r.reportDate).filter(Boolean)))]
          .sort()
          .reverse();
        return (
          <section key={area}>
            <h2 style={{ marginTop: 24 }}>{area}</h2>
            <div className="history-scroll">
              <table className="history">
                <thead>
                  <tr>
                    <th scope="col">Test</th>
                    {dates.map((d) => (
                      <th scope="col" key={d} className="mono">
                        {formatDate(d)}
                      </th>
                    ))}
                    <th scope="col">Graph</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((t) => {
                    const byDate = new Map(t.readings.map((r) => [r.reportDate, r]));
                    const last = t.readings[t.readings.length - 1];
                    const ranged = [...t.readings].reverse().find((r) => r.range_as_printed);
                    return (
                      <tr key={t.standard_name}>
                        <th scope="row">
                          <Link href={`/tests/${encodeURIComponent(t.standard_name)}`}>{t.standard_name}</Link>
                          <div className="small">
                            {[unitText(last), ranged && rangeLabel(ranged.range_as_printed)].filter(Boolean).join(" · ")}
                          </div>
                        </th>
                        {dates.map((d, i) => {
                          const r = byDate.get(d);
                          const out = r && isOutOfRange(r);
                          return (
                            <td
                              key={d}
                              className="mono"
                              style={{ color: out ? "var(--orange)" : undefined, fontWeight: i === 0 || out ? 700 : 400 }}
                            >
                              {r ? displayValue(r) : ""}
                              {out && <OutMark />}
                            </td>
                          );
                        })}
                        <td aria-hidden="true" style={{ width: 120, minWidth: 120 }}>
                          {t.readings.filter((r) => r.number != null).length >= 2 && (
                            <SmallTrend readings={t.readings} height={44} axis={false} />
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        );
      })}

      <p className="footer-note">
        Orange means that result was outside the range printed on its report. Tests with one result so far are on My
        tests. This app keeps your reports in one place. It doesn&apos;t give medical advice.
      </p>
      <TabBar active="tests" />
    </div>
  );
}
