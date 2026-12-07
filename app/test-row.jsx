import Link from "next/link";
import { displayValue, unitText, outFlag } from "@/lib/units";

// One row on My tests: name, how many results since which year, the last
// value with its unit under it, and ›. Shared by the list and the search.
export default function TestRow({ t, showArea = false }) {
  const latest = t.readings[t.readings.length - 1];
  const n = t.readings.length;
  const first = t.readings[0].reportDate?.slice(0, 4);
  const last = latest.reportDate?.slice(0, 4);
  const when = !first ? "" : n === 1 || first === last ? `, ${last}` : ` since ${first}`;
  return (
    <Link
      href={`/tests/${encodeURIComponent(t.standard_name)}`}
      className="row"
      style={{ display: "flex", gap: 12, alignItems: "center" }}
    >
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 700 }}>{t.standard_name}</div>
        <div className="small">
          {showArea ? `${t.body_area} · ` : ""}
          {n} result{n === 1 ? "" : "s"}
          {when}
        </div>
      </div>
      <div
        className={`result-value${latest.number == null ? " words" : ""}`}
        style={{ color: isOut(latest) ? "var(--orange)" : "var(--ink)" }}
      >
        {displayValue(latest)}
        {outFlag(latest.flag) ? ` ${latest.flag}` : ""}
        {latest.number != null && unitText(latest) && (
          <div className="small" style={{ fontWeight: 400 }}>
            {unitText(latest)}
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
  if (outFlag(r.flag)) return true;
  if (r.number == null) return false;
  if (r.range_low != null && r.number < r.range_low) return true;
  if (r.range_high != null && r.number > r.range_high) return true;
  return false;
}
