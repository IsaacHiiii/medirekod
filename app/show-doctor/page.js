import Link from "next/link";
import TabBar from "../TabBar";
import { loadId } from "@/lib/id";
import { loadPins } from "@/lib/pins";
import { allResults, groupByTest, isOutOfRange, AREA_ORDER, sampleLabel } from "@/lib/results";
import SmallTrend from "../small-trend";
import { formatDate, displayValue, tidyCase, rangeLabel, unitText } from "@/lib/units";
import OutMark from "../out-mark";
import RangeBands from "../range-bands";

export const dynamic = "force-dynamic";

function age(dob) {
  if (!dob) return null;
  const d = new Date(dob + "T00:00:00+08:00");
  if (isNaN(d)) return null;
  const now = new Date();
  let a = now.getFullYear() - d.getFullYear();
  const m = now.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < d.getDate())) a--;
  return a >= 0 && a < 130 ? a : null;
}

function rows(list, none) {
  if (none) return null;
  const filled = (list || []).filter((r) => Object.values(r).some((v) => v && String(v).trim()));
  return filled.length > 0 ? filled : null;
}

export default async function ShowDoctorPage() {
  const profile = (await loadId()) || {};
  const pins = await loadPins();
  const tests = groupByTest(await allResults());

  // Latest results: one reading per test, from the latest report that has it
  const latest = tests
    // the test's merged name, not one report's spelling of it
    .map((t) => ({ ...t.readings[t.readings.length - 1], standard_name: t.standard_name, body_area: t.body_area, sample: sampleLabel(t.readings[t.readings.length - 1]) }))
    .filter((r) => r.number != null)
    .sort((a, b) => (b.reportDate || "").localeCompare(a.reportDate || ""));
  const latestReport = latest[0];
  // This visit's results under My tests' headings; anything older after it
  const byArea = (list) => {
    const areas = new Map();
    for (const r of list) {
      if (!areas.has(r.body_area)) areas.set(r.body_area, []);
      areas.get(r.body_area).push(r);
    }
    const at = (a) => (AREA_ORDER.includes(a) ? AREA_ORDER.indexOf(a) : 999);
    return [...areas.entries()].sort((a, b) => at(a[0]) - at(b[0]));
  };
  const current = byArea(latest.filter((r) => r.reportDate === latestReport?.reportDate));
  const older = latest.filter((r) => r.reportDate !== latestReport?.reportDate);

  const summary = { none: [], notRecorded: [] };
  for (const [key, label] of [
    ["medicines", "medicines"],
    ["conditions", "conditions"],
    ["stays", "past stays and operations"],
  ]) {
    if (profile.noneFlags?.[key]) summary.none.push(label);
    else if (!rows(profile[key])) summary.notRecorded.push(label);
  }
  if (profile.noneFlags?.implants) summary.none.push("implants");
  else if (!profile.implants) summary.notRecorded.push("implants");
  if (!profile.familyHistory) summary.notRecorded.push("family history");
  if (!profile.bloodType) summary.notRecorded.push("blood type");
  // Tests no report ever printed a range for (weight, BP…): say nothing about range
  const noRange = new Set(
    tests.filter((t) => t.readings.every((r) => !r.range_as_printed)).map((t) => t.standard_name)
  );
  const pinnedTests = pins
    .map((p) => tests.find((t) => t.standard_name === p))
    .filter(Boolean);

  const years = tests.length
    ? `${tests[0].readings[0].reportDate?.slice(0, 4)} to ${latest[0]?.reportDate?.slice(0, 4)}`
    : "";

  return (
    <div className="page" style={{ background: "var(--sheet)", minHeight: "100vh" }}>
      <div className="top-bar">
        <h1>Patient record</h1>
        <Link href="/" className="secondary-button" style={{ width: "auto", padding: "0 20px", minHeight: 48 }}>
          Done
        </Link>
      </div>

      <h1 style={{ fontSize: 24 }}>{profile.name ? tidyCase(profile.name) : "Name not recorded"}</h1>
      <p className="small" style={{ marginTop: 4 }}>
        {[age(profile.dob), profile.sex?.toLowerCase()].filter(Boolean).join(", ") || "Age and sex not recorded"}
      </p>
      {(profile.emergencyName || profile.emergencyPhone) && (
        <p style={{ marginTop: 6 }}>
          <span className="small">Emergency contact: </span>
          {profile.emergencyName}
          {profile.emergencyPhone && (
            <span className="mono"> {profile.emergencyPhone}</span>
          )}
        </p>
      )}

      <div className="strong-box" style={{ marginTop: 16 }}>
        {rows(profile.allergies, profile.noneFlags?.allergies) ? (
          rows(profile.allergies).map((a, i) => (
            <div key={i} style={i > 0 ? { marginTop: 8 } : null}>
              <strong>Allergy:</strong> {a.what}
              {a.reaction && (
                <>
                  <br />
                  <strong>Reaction:</strong> {a.reaction}
                </>
              )}
            </div>
          ))
        ) : profile.noneFlags?.allergies ? (
          <strong>Allergies: None</strong>
        ) : (
          <strong>Allergies: Not recorded</strong>
        )}
      </div>

      {/* Sections with entries; the rest are named on one line each, so a
          doctor still sees "None" and "Not recorded" without empty headings */}
      {rows(profile.medicines, profile.noneFlags?.medicines) && (
        <>
          <h2>Medicines</h2>
          <div className="rows">
            {rows(profile.medicines).map((m, i) => (
              <div className="row" key={i}>
                {[m.name, m.for ? `for ${m.for}` : null].filter(Boolean).join(", ")}
                {m.since ? ` (since ${m.since})` : ""}
              </div>
            ))}
          </div>
        </>
      )}

      {rows(profile.conditions, profile.noneFlags?.conditions) && (
        <>
          <h2>Conditions</h2>
          <div className="rows">
            {rows(profile.conditions).map((c, i) => (
              <div className="row" key={i}>
                {c.what}
                {c.year ? `, since ${c.year}` : ""}
              </div>
            ))}
          </div>
        </>
      )}

      {rows(profile.stays, profile.noneFlags?.stays) && (
        <>
          <h2>Past stays and operations</h2>
          <div className="rows">
            {rows(profile.stays).map((s, i) => (
              <div className="row" key={i}>
                {s.year}: {s.what}
                {s.where ? `, ${s.where}` : ""}
              </div>
            ))}
          </div>
        </>
      )}

      {(profile.implants || profile.familyHistory || profile.bloodType) && (
        <div className="rows" style={{ marginTop: 16 }}>
          {profile.implants && (
            <div className="row">
              <span className="small">Implants</span>
              <div>{profile.implants}</div>
            </div>
          )}
          {profile.familyHistory && (
            <div className="row">
              <span className="small">Family history</span>
              <div>{profile.familyHistory}</div>
            </div>
          )}
          {profile.bloodType && (
            <div className="row">
              <span className="small">Blood type</span>
              <div className="mono">{profile.bloodType}</div>
            </div>
          )}
        </div>
      )}

      {summary.none.length > 0 && (
        <p className="small" style={{ marginTop: 16 }}>
          <strong>None:</strong> {summary.none.join(", ")}
        </p>
      )}
      {summary.notRecorded.length > 0 && (
        <p className="small" style={{ marginTop: 4 }}>
          <strong>Not recorded:</strong> {summary.notRecorded.join(", ")}
        </p>
      )}

      {latest.length > 0 && (
        <>
          <h2>Latest results, {formatDate(latestReport.reportDate)}</h2>
          <p className="small" style={{ marginTop: -4 }}>{tidyCase(latestReport.reportProvider || "")}</p>
          {current.map(([area, list]) => (
            <div key={area}>
              <h3 style={{ fontSize: 17, fontWeight: 800, marginTop: 20, marginBottom: 6 }}>{area}</h3>
              <div className="rows">
                {list.map((r) => (
                  <ResultLine key={`${r.reportId}-${r.index}`} r={r} noRange={noRange.has(r.standard_name)} />
                ))}
              </div>
            </div>
          ))}
          {older.length > 0 && (
            <>
              <h3 style={{ fontSize: 17, fontWeight: 800, marginTop: 24, marginBottom: 2 }}>Not in the latest report</h3>
              <p className="small" style={{ marginBottom: 6 }}>The last time each of these was tested.</p>
              <div className="rows">
                {older.map((r) => (
                  <ResultLine key={`${r.reportId}-${r.index}`} r={r} noRange={noRange.has(r.standard_name)} year />
                ))}
              </div>
            </>
          )}
        </>
      )}

      {pinnedTests.length > 0 && (
        <>
          <h2>Over time, {years}</h2>
          {pinnedTests.map((t) => {
            const last = t.readings[t.readings.length - 1];
            return (
              <div className="box" key={t.standard_name} style={{ marginTop: 12 }}>
                <strong>{t.standard_name}</strong>
                <p className="small" style={{ marginTop: 2 }}>
                  {t.readings.length} results
                  {noRange.has(t.standard_name) ? "" : `. ${rangeLabel(last.range_as_printed) || "Range not printed"}`}
                </p>
                {!noRange.has(t.standard_name) && <RangeBands text={last.range_as_printed} />}
                <SmallTrend readings={t.readings} />
                <p className="small" style={{ marginTop: 4 }}>
                  <span className="mono">{last.value_as_printed}</span>{" "}
                  {unitText(last)}, {last.reportDate?.slice(0, 4)}
                </p>
              </div>
            );
          })}
        </>
      )}

      <p className="footer-note">
        Copied by the patient from their reports{years ? ` (${years})` : ""},
        exactly as printed. Orange results were outside the range printed on
        that report. Tap any result to see the original page. This app
        doesn&apos;t give medical advice.
      </p>
      <TabBar active="id" />
    </div>
  );
}

// One result: name and value on the first line, unit and printed range under
// it, so long graded ranges wrap under their own test. Tap: the original page,
// opened in place (a new tab can't be closed back to the app on a phone).
function ResultLine({ r, noRange, year }) {
  const out = isOutOfRange(r);
  const unit = unitText(r) || null;
  const range = noRange ? null : rangeLabel(r.range_as_printed) || "Range not printed";
  return (
    <details className="row original-page" style={{ display: "block" }}>
      <summary>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "baseline" }}>
        <span>
          {r.standard_name}
          {r.sample && <span className="small">, {r.sample}</span>}
          {year && <span className="small mono"> ({r.reportDate?.slice(0, 4)})</span>}
        </span>
        <span className="mono" style={{ fontWeight: 700, whiteSpace: "nowrap", color: out ? "var(--orange)" : "var(--ink)" }}>
          {displayValue(r)}
          {out && <OutMark />}
        </span>
      </div>
      {(unit || range) && (
        <div className="small" style={{ marginTop: 2 }}>
          {[unit, range].filter(Boolean).join(" · ")}
        </div>
      )}
      {!noRange && <RangeBands text={r.range_as_printed} />}
      </summary>
      <img src={`/api/page/${r.reportId}/${r.page}`} alt={`The report page for ${r.standard_name}`} loading="lazy" />
    </details>
  );
}

