import Link from "next/link";
import TabBar from "../TabBar";
import TestsSearch from "../tests-search";
import { allResults, groupByTest, isOutOfRange, PRIORITY_TESTS } from "@/lib/results";

export const dynamic = "force-dynamic";

const AREA_ORDER = [
  "Body measurements",
  "Sugar",
  "Cholesterol",
  "Liver",
  "Kidney",
  "Bone",
  "Blood count",
  "Thyroid",
  "Tumour markers",
  "Urine and stool",
  "Infection screening",
];

export default async function MyTestsPage() {
  const tests = groupByTest(await allResults());

  // National screening tests first (BP, sugar, cholesterol), then the rest
  // in body-area order, groups in PRD order.
  const priority = PRIORITY_TESTS.map((name) =>
    tests.find((t) => t.standard_name === name)
  ).filter(Boolean);
  const rest = tests.filter((t) => !PRIORITY_TESTS.includes(t.standard_name));

  const areas = new Map();
  for (const t of rest) {
    if (!areas.has(t.body_area)) areas.set(t.body_area, []);
    areas.get(t.body_area).push(t);
  }
  const orderedAreas = [...areas.entries()].sort((a, b) => {
    const ai = AREA_ORDER.indexOf(a[0]);
    const bi = AREA_ORDER.indexOf(b[0]);
    return (ai === -1 ? 999 : ai) - (bi === -1 ? 999 : bi);
  });

  const first = tests[0]?.readings[0]?.reportDate?.slice(0, 4);
  const last = tests[0]?.readings[tests[0].readings.length - 1]?.reportDate?.slice(0, 4);
  const span = tests.length > 0 && first ? `, ${first} to ${last}` : "";
  // Headline span covers all reports, not just the first test
  const allYears = new Set(tests.flatMap((t) => t.readings.map((r) => r.reportDate?.slice(0, 4)).filter(Boolean)));
  const minYear = allYears.size ? Math.min(...allYears) : null;
  const maxYear = allYears.size ? Math.max(...allYears) : null;
  const allSpan =
    minYear ? `, ${minYear} to ${maxYear}` : "";

  function TestRow({ t }) {
    const latest = t.readings[t.readings.length - 1];
    const flagged = isOutOfRange(latest);
    return (
      <Link href={`/tests/${encodeURIComponent(t.standard_name)}`} className="row" style={{ display: "block" }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "baseline" }}>
          <span style={{ fontWeight: 700 }}>{t.standard_name}</span>
          <span
            className="mono"
            style={{
              fontSize: 22,
              fontWeight: 700,
              whiteSpace: "nowrap",
              color: flagged ? "var(--orange)" : "var(--ink)",
            }}
          >
            {latest.value_as_printed}
            {latest.flag ? ` ${latest.flag}` : ""}
          </span>
        </div>
        <div className="small" style={{ display: "flex", justifyContent: "space-between" }}>
          <span>
            {t.readings.length} result{t.readings.length === 1 ? "" : "s"}
            {t.readings.length > 1 &&
              `, ${describeYears(t.readings.map((r) => r.reportDate?.slice(0, 4)))}`}
          </span>
          {latest.unit_as_printed && <span>{latest.unit_as_printed}</span>}
        </div>
      </Link>
    );
  }

  return (
    <div className="page">
      <h1>My tests</h1>
      <p className="small" style={{ marginTop: 8 }}>
        {tests.length > 0
          ? `From your reports${allSpan}. The tests clinics check most are at the top. Tap one to see how it's changed.`
          : "Nothing saved yet. Add a report first."}
      </p>

      {tests.length === 0 && (
        <div style={{ marginTop: 24 }}>
          <Link className="primary-button" href="/add">
            Add a report
          </Link>
        </div>
      )}

      {tests.length > 0 && (
        <TestsSearch tests={tests}>
          <div>
            {priority.length > 0 && (
              <div className="rows" style={{ marginTop: 16 }}>
                {priority.map((t) => (
                  <TestRow key={t.standard_name} t={t} />
                ))}
              </div>
            )}

            {orderedAreas.map(([area, list]) => (
              <div key={area}>
                <h2 style={{ marginTop: 24 }}>{area}</h2>
                <div className="rows">
                  {list.map((t) => (
                    <TestRow key={t.standard_name} t={t} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </TestsSearch>
      )}

      <p className="footer-note">
        Orange means that result was outside the range printed on its report.
        This app keeps your reports in one place. It doesn&apos;t give medical
        advice.
      </p>
      <TabBar active="tests" />
    </div>
  );
}

// "2011 and 2012", "2011, 2013 and 2015", "2011 to 2015" for consecutive runs
function describeYears(years) {
  const sorted = [...new Set(years)].sort();
  if (sorted.length === 0) return "";
  // consecutive full run
  let run = true;
  for (let i = 1; i < sorted.length; i++) {
    if (Number(sorted[i]) !== Number(sorted[i - 1]) + 1) run = false;
  }
  if (run && sorted.length > 2) return `${sorted[0]} to ${sorted[sorted.length - 1]}`;
  return sorted.join(sorted.length === 2 ? " and " : ", ").replace(/, ([^,]*)$/, " and $1");
}
