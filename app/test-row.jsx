import Link from "next/link";
import { displayValue, unitText, isOutOfRange as isOut } from "@/lib/units";
import OutMark from "./out-mark";
import SmallTrend from "./small-trend";

// One row on My tests: name, how many results since which year, the last
// value with its unit under it, ›, and a small chart when there are 2+
// numbers. Shared by the list and the search.
export default function TestRow({ t, showArea = false }) {
  const latest = t.readings[t.readings.length - 1];
  const n = t.readings.length;
  const first = t.readings[0].reportDate?.slice(0, 4);
  const last = latest.reportDate?.slice(0, 4);
  const when = !first
    ? ""
    : n === 1 || first === last
      ? `, ${last}`
      : ` since ${first}`;
  return (
    <Link
      href={`/tests/${encodeURIComponent(t.standard_name)}`}
      className="row"
      style={{ display: "block" }}
    >
      <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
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
          {isOut(latest) && <OutMark />}
          {latest.number != null && unitText(latest) && (
            <div className="small" style={{ fontWeight: 400 }}>
              {unitText(latest)}
            </div>
          )}
        </div>
        <span
          aria-hidden="true"
          style={{ color: "var(--muted)", fontSize: 22 }}
        >
          ›
        </span>
      </div>
      {/* Small chart of every year, orange dot = outside its report's range;
          the row's text already says the latest value, so readers skip it */}
      {t.readings.filter((r) => r.number != null).length >= 2 && (
        <div aria-hidden="true">
          <SmallTrend readings={t.readings} height={72} />
        </div>
      )}
    </Link>
  );
}
