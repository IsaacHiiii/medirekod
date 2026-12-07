import Link from "next/link";
import { displayValue, unitText, isOutOfRange as isOut } from "@/lib/units";
import OutMark from "./out-mark";
import Spark from "./spark";

// One row on My tests: name, how many results since which year, the last
// value with its unit under it, and ›, in fixed columns so graphs and
// values line up down the list. Shared by the list and the search.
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
    <Link href={`/tests/${encodeURIComponent(t.standard_name)}`} className="row test-row">
      <div className="test-row-name">
        <div style={{ fontWeight: 700 }}>{t.standard_name}</div>
        <div className="small" style={{ marginTop: 2 }}>
          {showArea ? `${t.body_area} · ` : ""}
          {n} result{n === 1 ? "" : "s"}
          {when}
        </div>
      </div>
      {/* One lane down the list for the graph; empty when there isn't one */}
      <div className="test-row-graph">
        <Spark readings={t.readings} />
      </div>
      <div
        className={`result-value test-row-value${latest.number == null ? " words" : ""}`}
        style={{ color: isOut(latest) ? "var(--orange)" : "var(--ink)" }}
      >
        {latest.number == null
          ? // Words break before "(", never at a hyphen ("Non-Reactive(0.29)")
            displayValue(latest).replace(/-/g, "\u2011").replace(/\(/g, "\u200B(")
          : displayValue(latest)}
        {isOut(latest) && <OutMark />}
        {latest.number != null && unitText(latest) && (
          <div className="small" style={{ fontWeight: 400, whiteSpace: "normal" }}>
            {/* a long unit wraps after "/" (ml/min/1.73) */}
            {unitText(latest).replace(/\//g, "/\u200B")}
          </div>
        )}
      </div>
      <svg className="test-row-chevron" width="8" height="14" viewBox="0 0 8 14" aria-hidden="true">
        <path d="M1.5 1.5 6.5 7l-5 5.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </Link>
  );
}
