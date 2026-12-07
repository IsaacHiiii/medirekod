import Link from "next/link";
import TabBar from "../TabBar";
import TestsSearch from "../tests-search";
import { allResults, groupByTest, PRIORITY_TESTS, AREA_ORDER, isMainTest } from "@/lib/results";
import TestRow from "../test-row";

export const dynamic = "force-dynamic";


export default async function MyTestsPage() {
  const tests = groupByTest(await allResults());

  // National screening tests first (BP, sugar, cholesterol), then the rest
  // in body-area order, groups in PRD order.
  const priority = PRIORITY_TESTS.map((name) =>
    tests.find((t) => t.standard_name === name)
  ).filter(Boolean);
  const rest = tests.filter((t) => !PRIORITY_TESTS.includes(t.standard_name));
  // Common tests and anything tracked over 2+ reports first; one-off tests
  // and examination findings folded away below, so the page stays short
  const byArea = (list) => {
    const areas = new Map();
    for (const t of list) {
      if (!areas.has(t.body_area)) areas.set(t.body_area, []);
      areas.get(t.body_area).push(t);
    }
    return [...areas.entries()].sort((a, b) => {
      const ai = AREA_ORDER.indexOf(a[0]);
      const bi = AREA_ORDER.indexOf(b[0]);
      return (ai === -1 ? 999 : ai) - (bi === -1 ? 999 : bi);
    });
  };
  const orderedAreas = byArea(rest.filter(isMainTest));
  const others = rest.filter((t) => !isMainTest(t));
  const otherAreas = byArea(others);
  const areaList = ([area, list]) => (
    <div key={area}>
      <h2 style={{ marginTop: 24 }}>{area}</h2>
      <div className="rows">
        {list.map((t) => (
          <TestRow key={t.standard_name} t={t} />
        ))}
      </div>
    </div>
  );

  return (
    <div className="page">
      <h1>My tests</h1>

      {tests.length === 0 && (
        <div style={{ marginTop: 24 }}>
          <p className="small" style={{ marginBottom: 16 }}>
            Nothing saved yet. Add a report first.
          </p>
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

            {orderedAreas.map(areaList)}

            {others.length > 0 && (
              <details style={{ marginTop: 32 }}>
                <summary className="secondary-button">
                  Other tests and findings ({others.length})
                </summary>
                <p className="small" style={{ marginTop: 12 }}>
                  Tests with one result so far, and the doctor&apos;s examination notes.
                </p>
                {otherAreas.map(areaList)}
              </details>
            )}
          </div>
        </TestsSearch>
      )}

      <p className="footer-note">
        ■ means that result was outside the range printed on its report.
        This app keeps your reports in one place. It doesn&apos;t give medical
        advice.
      </p>
      <TabBar active="tests" />
    </div>
  );
}
