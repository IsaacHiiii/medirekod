"use client";

import { useState } from "react";
import Link from "next/link";

// Search over the test list: name, printed name, or body area. Empty query:
// the normal grouped list (children) shows below the search box. Typing:
// the grouped list is replaced by the filtered matches.
export default function TestsSearch({ children, tests }) {
  const [query, setQuery] = useState("");

  const q = query.trim().toLowerCase();
  const matches = q
    ? tests.filter(
        (t) =>
          t.standard_name.toLowerCase().includes(q) ||
          (t.name_as_printed || "").toLowerCase().includes(q) ||
          t.body_area.toLowerCase().includes(q)
      )
    : [];

  return (
    <div>
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search tests — weight, BMI, haemoglobin…"
        aria-label="Search tests"
        style={{
          width: "100%",
          fontSize: 18,
          padding: "12px 14px",
          border: "1px solid var(--border)",
          borderRadius: 6,
          background: "var(--sheet)",
          color: "var(--ink)",
          fontFamily: "inherit",
        }}
      />
      {!q && children}
      {q && (
        <>
          <p className="small" style={{ marginTop: 8 }}>
            {matches.length} match{matches.length === 1 ? "" : "es"}
            {matches.length === 0 &&
              ' — try another word, e.g. "cholesterol"'}
          </p>
          <div className="rows" style={{ marginTop: 8 }}>
            {matches.map((t) => (
              <MatchRow key={t.standard_name} t={t} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function MatchRow({ t }) {
  const latest = t.readings[t.readings.length - 1];
  const flagged =
    latest.flag != null ||
    (latest.number != null &&
      ((latest.range_low != null && latest.number < latest.range_low) ||
        (latest.range_high != null && latest.number > latest.range_high)));
  return (
    <Link
      href={`/tests/${encodeURIComponent(t.standard_name)}`}
      className="row"
      style={{ display: "block" }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          gap: 8,
          alignItems: "baseline",
        }}
      >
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
      <div className="small">
        {t.body_area}
        {t.readings.length > 0 &&
          ` · ${t.readings.length} result${t.readings.length === 1 ? "" : "s"}`}
        {latest.unit_as_printed && ` · ${latest.unit_as_printed}`}
      </div>
    </Link>
  );
}
