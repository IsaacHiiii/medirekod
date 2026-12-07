import Link from "next/link";
import BackLink from "../../back-link";
import TabBar from "../../TabBar";
import TrendChart from "../../trend-chart";
import PinButton from "../../pin-button";
import { allResults, groupByTest, isOutOfRange, majorityUnit, normaliseUnit, sampleLabel } from "@/lib/results";
import { displayValue, rangeLabel, unitText, tidyCase } from "@/lib/units";
import OutMark from "../../out-mark";
import RangeBands from "../../range-bands";
import { loadPins } from "@/lib/pins";
import { loadId } from "@/lib/id";

export const dynamic = "force-dynamic";

// A test page for every test (design 2b/2c): last result big, a graph
// across the years, every reading with its range and provider, the original
// page one tap away, and Add to Show doctor.
export default async function TestPage({ params }) {
  const { name: rawName } = await params;
  const name = decodeURIComponent(rawName);
  const tests = groupByTest(await allResults());
  const test = tests.find((t) => t.standard_name === name);

  if (!test) {
    return (
      <div className="page">
        <h1>Test not found</h1>
        <p style={{ marginTop: 12 }}>
          <Link href="/tests">← Back to My tests</Link>
        </p>
      </div>
    );
  }

  const pins = await loadPins();
  const profile = await loadId();
  const readings = test.readings;
  const latest = readings[readings.length - 1];
  const latestYear = latest.reportDate?.slice(0, 4);

  // Dashed line where a medicine started (design 2c): medicines in My ID
  // with a year, when this test's page is one of BP/glucose/cholesterol.
  const medicineStarts = (profile?.medicines || [])
    .filter((m) => m.since && /\d{4}/.test(m.since))
    .map((m) => ({ name: m.name, year: m.since.match(/\d{4}/)[0] }))
    .map((m) => ({ ...m, date: latest.reportDate?.replace(/^\d{4}/, m.year) }))
    .filter((m, i, arr) => arr.findIndex((x) => x.date === m.date) === i);

  const numeric = readings.filter((r) => r.number != null);
  const textOnly = numeric.length === 0;

  // Weight, height, BP and the like: no report ever printed a range, so
  // range wording would be noise. Flags (H/L/*) still show when printed.
  const neverRanged = readings.every((r) => !r.range_as_printed);

  // Plain sentence about range history (show-not-judge: facts only)
  const outCount = readings.filter(isOutOfRange).length;
  const inCount = readings.length - outCount;
  const sentence =
    readings.length === 1
      ? outCount
        ? "Outside the lab's range on this report."
        : latest.range_as_printed
          ? "Inside the lab's range."
          : "The lab didn't print a range."
      : outCount === 0
        ? `Inside the lab's range on all ${readings.length} reports.`
        : outCount === readings.length
          ? `Outside the lab's range on all ${readings.length} reports.`
          : `Outside the lab's range on ${outCount} report${outCount === 1 ? "" : "s"}, inside it on ${inCount}.`;

  // Shade only when every report printed the same plain range
  const sameRange =
    numeric.length > 0 &&
    numeric.every((r) => r.range_low != null || r.range_high != null) &&
    new Set(numeric.map((r) => `${r.range_low}|${r.range_high}`)).size === 1;

  return (
    <div className="page">
      <div className="top-bar">
        <BackLink href="/tests">← My tests</BackLink>
      </div>

      <p className="small" style={{ fontWeight: 700 }}>{test.body_area}</p>
      <h1>{test.standard_name}</h1>

      <div className="reading-section" style={{ marginTop: 16 }}>
        <span className="small">Last result, {latestYear}</span>
        <div
          className="mono"
          style={{
            fontSize: latest.number == null ? 24 : 44,
            fontWeight: 700,
            lineHeight: 1.2,
            overflowWrap: "anywhere",
            color: isOutOfRange(latest) ? "var(--orange)" : "var(--ink)",
          }}
        >
          {displayValue(latest)}
          {unitText(latest) && (
            <span style={{ fontSize: 22, color: "var(--muted)", marginLeft: 6 }}>
              {unitText(latest)}
            </span>
          )}
          {isOutOfRange(latest) && <OutMark />}
        </div>
        <span className="small">{tidyCase(latest.reportProvider || "")}</span>
        {!(neverRanged && !isOutOfRange(latest)) && (
          <div style={{ marginTop: 6 }}>
            <span
              className="small"
              style={{ color: isOutOfRange(latest) ? "var(--orange)" : "var(--muted)", fontWeight: 700 }}
            >
              {isOutOfRange(latest) ? "Outside the lab's range" : latest.range_as_printed ? "Inside the lab's range" : "The lab didn't print a range"}
            </span>
          </div>
        )}
      </div>

      <h2 style={{ marginTop: 24 }}>
        {readings[0].reportDate?.slice(0, 4) === latestYear
          ? latestYear
          : `${readings[0].reportDate?.slice(0, 4)} to ${latestYear}`}
      </h2>
      {textOnly ? (
        <p className="small">
          This test&apos;s results are words, not numbers, so they&apos;re listed below
          instead of a graph.
        </p>
      ) : (
        <>
          <div className="reading-section" style={{ marginTop: 0 }}>
            <TrendChart readings={readings} medicineStarts={[]} />
          </div>
          <p className="small" style={{ marginTop: 4 }}>
            {readings.length} result{readings.length === 1 ? "" : "s"}
            {unitNote(readings) ? `, graphed in ${unitNote(readings)}` : ""}.
            {sameRange
              ? " The shaded band is the range the labs printed."
              : readings.some((r) => r.range_as_printed)
                ? " The labs printed different ranges over the years, so no band is drawn. Each result below shows the range from its own report."
                : ""}
          </p>
          {medicineStarts.length > 0 && (
            <p className="small" style={{ marginTop: 4 }}>
              ‡ {medicineStarts.map((m) => `${m.name} started ${m.year}`).join(", ")}
            </p>
          )}
        </>
      )}

      <h2 style={{ marginTop: 24 }}>Every result ({readings.length})</h2>
      <div className="rows">
        {[...readings].reverse().map((r) => (
          <div className="row" key={`${r.reportId}-${r.index}`}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "baseline" }}>
              <span>
                <strong className="mono">{r.reportDate?.slice(0, 4)}</strong>
                {sampleLabel(r) && <span className="small">, {sampleLabel(r)}</span>}
              </span>
              <span
                className={`result-value${r.number == null ? " words" : ""}`}
                style={{ color: isOutOfRange(r) ? "var(--orange)" : "var(--ink)" }}
              >
                {displayValue(r)}
                {unitText(r) && (
                  <span style={{ fontSize: 15, color: "var(--muted)", marginLeft: 4 }}>
                    {unitText(r)}
                  </span>
                )}
                {isOutOfRange(r) && <OutMark />}
              </span>
            </div>
            {/* Clinic, then the range with its bands under it */}
            <div className="small" style={{ marginTop: 2 }}>{tidyCase(r.reportProvider || "")}</div>
            {(r.range_as_printed || !neverRanged) && (
              <div className="small">{rangeLabel(r.range_as_printed) || "Range not printed"}</div>
            )}
            <RangeBands text={r.range_as_printed} />
            <details className="original-page">
              <summary className="small page-link">
                <span className="when-closed">See the original page</span>
                <span className="when-open">Hide the page</span>
              </summary>
              <img src={`/api/page/${r.reportId}/${r.page}`} alt="The original report page" loading="lazy" />
            </details>
          </div>
        ))}
      </div>

      {!(neverRanged && outCount === 0) && (
        <p className="small" style={{ marginTop: 16, borderLeft: "3px solid var(--ink)", paddingLeft: 10 }}>
          {sentence}
        </p>
      )}

      <div style={{ marginTop: 16 }}>
        <PinButton test={test.standard_name} pinned={pins.includes(test.standard_name)} />
      </div>

      <p className="footer-note">
        Copied from your reports as printed. Ask your doctor what the results
        mean. This app keeps your reports in one place. It doesn&apos;t give
        medical advice.
      </p>
      <TabBar active="tests" />
    </div>
  );
}

// The graph's unit, when readings print mixed units (169 cm vs 1.68 m):
// exact conversions join one line; incompatible ones stay off the graph.
function unitNote(readings) {
  const units = new Set(readings.map(normaliseUnit).filter(Boolean));
  if (units.size <= 1) return null;
  return majorityUnit(readings);
}
