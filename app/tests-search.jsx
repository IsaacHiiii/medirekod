"use client";

import { useState } from "react";
import TestRow from "./test-row";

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
      <label style={{ display: "block", marginTop: 16 }}>
        <span className="small" style={{ fontWeight: 700 }}>
          Find a test
        </span>
        <span style={{ position: "relative", display: "block", marginTop: 4 }}>
        <svg
          aria-hidden="true"
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="var(--muted)"
          strokeWidth="2.5"
          strokeLinecap="round"
          style={{ position: "absolute", left: 14, top: 14, pointerEvents: "none" }}
        >
          <circle cx="10.5" cy="10.5" r="6.5" />
          <line x1="15.5" y1="15.5" x2="21" y2="21" />
        </svg>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cholesterol, sugar, urine…"
          style={{
            display: "block",
            width: "100%",
            minHeight: 48,
            fontSize: 17,
            padding: "0 12px 0 44px",
            border: "1px solid var(--band-edge)",
            borderRadius: 6,
            background: "var(--sheet)",
            color: "var(--ink)",
            fontFamily: "inherit",
          }}
        />
        </span>
      </label>
      {!q && children}
      {q && (
        <>
          <p className="small" style={{ marginTop: 8 }}>
            {matches.length} match{matches.length === 1 ? "" : "es"}
            {matches.length === 0 && '. Try another word, like "cholesterol".'}
          </p>
          <div className="rows" style={{ marginTop: 8 }}>
            {matches.map((t) => (
              <TestRow key={t.standard_name} t={t} showArea />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
