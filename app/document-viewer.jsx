"use client";

import { useState } from "react";

// Full document viewer: every saved page of a report, one tap to the next.
// Pages are the original photos/PDF page images, untouched.
export default function DocumentViewer({ reportId, pageCount }) {
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState(1);

  if (!open) {
    return (
      <button
        className="primary-button"
        onClick={() => {
          setOpen(true);
          setPage(1);
        }}
      >
        Open the document ({pageCount} page{pageCount === 1 ? "" : "s"})
      </button>
    );
  }

  return (
    <div className="box" style={{ padding: 12 }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 8,
        }}
      >
        <button
          className="secondary-button"
          style={{ minHeight: 44, width: "auto", padding: "0 16px", fontSize: 15 }}
          onClick={() => setOpen(false)}
        >
          ✕ Close
        </button>
        <span className="mono small" style={{ fontWeight: 700 }}>
          Page {page} of {pageCount}
        </span>
      </div>
      <img
        src={`/api/page/${reportId}/${page}`}
        alt={`Page ${page} of the report`}
        style={{ width: "100%", borderRadius: 6, border: "1px solid var(--border)" }}
      />
      <div style={{ marginTop: 10, display: "flex", gap: 8 }}>
        <button
          className="secondary-button"
          style={{ minHeight: 48, fontSize: 16 }}
          disabled={page === 1}
          onClick={() => setPage((p) => p - 1)}
        >
          ← Previous page
        </button>
        <button
          className="primary-button"
          style={{ minHeight: 48, fontSize: 16 }}
          disabled={page === pageCount}
          onClick={() => setPage((p) => p + 1)}
        >
          Next page →
        </button>
      </div>
    </div>
  );
}
