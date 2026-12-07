import Link from "next/link";
import TabBar from "../TabBar";
import { loadId } from "@/lib/id";
import { loadPins } from "@/lib/pins";
import { allResults, groupByTest, isOutOfRange } from "@/lib/results";
import SmallTrend from "../small-trend";
import { formatDate } from "@/lib/units";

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
    .map((t) => ({ ...t.readings[t.readings.length - 1], standard_name: t.standard_name }))
    .filter((r) => r.number != null)
    .sort((a, b) => (b.reportDate || "").localeCompare(a.reportDate || ""));
  const latestReport = latest[0];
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

      <h1 style={{ fontSize: 24 }}>{profile.name || "Not recorded"}</h1>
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

      <h2>Medicines</h2>
      {rows(profile.medicines, profile.noneFlags?.medicines) ? (
        <div className="rows">
          {rows(profile.medicines).map((m, i) => (
            <div className="row" key={i}>
              {m.name}, {m.for ? `for ${m.for}` : ""}
              {m.since ? ` (since ${m.since})` : ""}
            </div>
          ))}
        </div>
      ) : (
        <p className="small">{profile.noneFlags?.medicines ? "None" : "Not recorded"}</p>
      )}

      <h2>Conditions</h2>
      {rows(profile.conditions, profile.noneFlags?.conditions) ? (
        <div className="rows">
          {rows(profile.conditions).map((c, i) => (
            <div className="row" key={i}>
              {c.what}
              {c.year ? `, since ${c.year}` : ""}
            </div>
          ))}
        </div>
      ) : (
        <p className="small">{profile.noneFlags?.conditions ? "None" : "Not recorded"}</p>
      )}

      <h2>Past stays and operations</h2>
      {rows(profile.stays, profile.noneFlags?.stays) ? (
        <div className="rows">
          {rows(profile.stays).map((s, i) => (
            <div className="row" key={i}>
              {s.year}: {s.what}
              {s.where ? `, ${s.where}` : ""}
            </div>
          ))}
        </div>
      ) : (
        <p className="small">{profile.noneFlags?.stays ? "None" : "Not recorded"}</p>
      )}

      <h2>Implants</h2>
      <p className="small">
        {profile.implants || (profile.noneFlags?.implants ? "None" : "Not recorded")}
      </p>

      <h2>Family history</h2>
      <p className="small">{profile.familyHistory || "Not recorded"}</p>

      <h2>Blood type</h2>
      <p className="mono">{profile.bloodType || "Not recorded"}</p>

      {latest.length > 0 && (
        <>
          <h2>Latest results, {formatDate(latestReport.reportDate)}</h2>
          <p className="small" style={{ marginTop: -4 }}>{latestReport.reportProvider}</p>
          <div className="rows">
            {latest.map((r) => (
              <Link
                key={`${r.reportId}-${r.index}`}
                href={`/api/page/${r.reportId}/${r.page}`}
                target="_blank"
                rel="noreferrer"
                className="row"
                style={{ display: "grid", gridTemplateColumns: "1fr auto auto", gap: 8, alignItems: "baseline" }}
              >
                <span>{r.standard_name}</span>
                <span
                  className="mono"
                  style={{ fontWeight: 700, color: isOutOfRange(r) ? "var(--orange)" : "var(--ink)" }}
                >
                  {r.value_as_printed}
                  {r.flag ? ` ${r.flag}` : ""}
                </span>
                <span className="small">{noRange.has(r.standard_name) ? "" : r.range_as_printed || "not printed"}</span>
              </Link>
            ))}
          </div>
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
                  {noRange.has(t.standard_name) ? "" : `. Range: ${last.range_as_printed || "not printed"}`}
                </p>
                <SmallTrend readings={t.readings} />
                <p className="small" style={{ marginTop: 4 }}>
                  <span className="mono">{last.value_as_printed}</span>{" "}
                  {last.unit_as_printed}, {last.reportDate?.slice(0, 4)}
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
