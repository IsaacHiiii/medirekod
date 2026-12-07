import Link from "next/link";
import { majorityUnit, plotNumber } from "@/lib/units";

// One row on My tests (design 2): name, a tiny line across the years with
// the result count, the last value with its unit under it, and ›.
// Shared by the grouped list and the search results.
export default function TestRow({ t, showArea = false }) {
  const latest = t.readings[t.readings.length - 1];
  const flagged = isOut(latest);
  const count = `${t.readings.length} result${t.readings.length === 1 ? "" : "s"}`;
  const years =
    t.readings.length > 1
      ? `, ${describeYears(t.readings.map((r) => r.reportDate?.slice(0, 4)))}`
      : t.readings.length === 1 && latest.reportDate
        ? `, ${latest.reportDate.slice(0, 4)}`
        : "";
  return (
    <Link
      href={`/tests/${encodeURIComponent(t.standard_name)}`}
      className="row"
      style={{ display: "flex", gap: 8, alignItems: "center" }}
    >
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 700 }}>{t.standard_name}</div>
        <div className="small" style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <Sparkline readings={t.readings} />
          <span>
            {showArea ? `${t.body_area} · ` : ""}
            {count}
            {years}
          </span>
        </div>
      </div>
      <div
        className={`result-value${latest.number == null ? " words" : ""}`}
        style={{ color: flagged ? "var(--orange)" : "var(--ink)" }}
      >
        {latest.value_as_printed}
        {latest.flag ? ` ${latest.flag}` : ""}
        {latest.unit_as_printed && (
          <div className="small" style={{ fontWeight: 400 }}>
            {latest.unit_as_printed}
          </div>
        )}
      </div>
      <span aria-hidden="true" style={{ color: "var(--muted)", fontSize: 22 }}>
        ›
      </span>
    </Link>
  );
}

// Same rule as isOutOfRange in lib/results.js (that file reads from disk,
// so it can't be imported into the search box, which runs in the browser)
function isOut(r) {
  if (r.flag) return true;
  if (r.number == null) return false;
  if (r.range_low != null && r.number < r.range_low) return true;
  if (r.range_high != null && r.number > r.range_high) return true;
  return false;
}

// Tiny line: points spaced by real date, one unit, ink line; only the last
// dot is drawn, orange when that result was outside its printed range.
// Decorative: the numbers are on the test's own page, so it's hidden from
// screen readers. Word-only tests get no line.
const W = 40;
const H = 18;
const PAD = 3;
function Sparkline({ readings }) {
  const unit = majorityUnit(readings);
  const pts = readings
    .map((r) => ({
      t: new Date((r.reportDate || "") + "T00:00:00").getTime(),
      v: plotNumber(r, unit),
      out: isOut(r),
    }))
    .filter((p) => p.v != null && !isNaN(p.t));
  if (pts.length === 0) return null;

  const ts = pts.map((p) => p.t);
  const vs = pts.map((p) => p.v);
  const [t0, t1] = [Math.min(...ts), Math.max(...ts)];
  const [v0, v1] = [Math.min(...vs), Math.max(...vs)];
  const x = (t) => (t1 === t0 ? W / 2 : PAD + ((t - t0) / (t1 - t0)) * (W - 2 * PAD));
  const y = (v) => (v1 === v0 ? H / 2 : H - PAD - ((v - v0) / (v1 - v0)) * (H - 2 * PAD));
  const last = pts[pts.length - 1];

  return (
    <svg width={W} height={H} aria-hidden="true" style={{ flexShrink: 0 }}>
      {pts.length > 1 && (
        <polyline
          points={pts.map((p) => `${x(p.t)},${y(p.v)}`).join(" ")}
          fill="none"
          stroke="var(--ink)"
          strokeWidth={1.5}
          strokeLinejoin="round"
        />
      )}
      <circle
        cx={x(last.t)}
        cy={y(last.v)}
        r={2.5}
        fill={last.out ? "var(--orange)" : "var(--ink)"}
      />
    </svg>
  );
}

// "2011 and 2012", "2011, 2013 and 2015", "2011 to 2015" for consecutive runs
function describeYears(years) {
  const sorted = [...new Set(years.filter(Boolean))].sort();
  if (sorted.length === 0) return "";
  let run = true;
  for (let i = 1; i < sorted.length; i++) {
    if (Number(sorted[i]) !== Number(sorted[i - 1]) + 1) run = false;
  }
  if (run && sorted.length > 2) return `${sorted[0]} to ${sorted[sorted.length - 1]}`;
  return sorted.join(sorted.length === 2 ? " and " : ", ").replace(/, ([^,]*)$/, " and $1");
}
