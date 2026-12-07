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
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search, like weight or haemoglobin"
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
