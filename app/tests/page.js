import Link from "next/link";
import TabBar from "../TabBar";
import TestsSearch from "../tests-search";
import { allResults, groupByTest, PRIORITY_TESTS } from "@/lib/results";
import TestRow from "../test-row";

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

  // Headline span covers all reports, not just the first test
  const allYears = new Set(tests.flatMap((t) => t.readings.map((r) => r.reportDate?.slice(0, 4)).filter(Boolean)));
  const minYear = allYears.size ? Math.min(...allYears) : null;
  const maxYear = allYears.size ? Math.max(...allYears) : null;
  const allSpan =
    minYear ? `, ${minYear} to ${maxYear}` : "";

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
