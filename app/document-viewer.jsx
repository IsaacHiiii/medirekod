"use client";

import { useState } from "react";
import { uploadPages } from "@/lib/supabase-browser";

// Full document viewer: every saved page of a report, one tap to the next.
// Pages are the original photos/PDF page images; a page scanned sideways can
// be turned (the reader can't tell it's sideways and reads it wrongly).
export default function DocumentViewer({ reportId, pageCount }) {
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [turning, setTurning] = useState(false);
  const [turned, setTurned] = useState(0); // a new picture address after each turn
  const [error, setError] = useState(null);

  // A quarter turn (right = clockwise), saved in place of the old picture
  async function turn(right) {
    setTurning(true);
    setError(null);
    try {
      const blob = await fetch(`/api/page/${reportId}/${page}?v=${turned}`).then((r) => {
        if (!r.ok) throw new Error("The page couldn't be opened.");
        return r.blob();
      });
      const img = await createImageBitmap(blob);
      const canvas = document.createElement("canvas");
      canvas.width = img.height;
      canvas.height = img.width;
      const ctx = canvas.getContext("2d");
      if (right) ctx.translate(img.height, 0);
      else ctx.translate(0, img.width);
      ctx.rotate(((right ? 1 : -1) * Math.PI) / 2);
      ctx.drawImage(img, 0, 0);
      const [path] = await uploadPages([canvas.toDataURL("image/jpeg", 0.92)]);
      const res = await fetch("/api/turn-page", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: reportId, page, path }),
      }).then((r) => r.json());
      if (res.error) throw new Error(res.error);
      setTurned((t) => t + 1);
    } catch (err) {
      setError(`${err.message} The page was left as it was.`);
    }
    setTurning(false);
  }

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
          style={{ minHeight: 48, width: "auto", padding: "0 16px", fontSize: 15 }}
          onClick={() => setOpen(false)}
        >
          ✕ Close
        </button>
        <span className="mono small" style={{ fontWeight: 700 }}>
          Page {page} of {pageCount}
        </span>
      </div>
      <img
        src={`/api/page/${reportId}/${page}?v=${turned}`}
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
      {/* Quiet: most pages are the right way up already */}
      <div className="page-turn">
        <p className="small" role="status">
          {turning ? "Turning…" : turned > 0 && !error ? "Turned." : "Page on its side?"}
        </p>
        <div>
          <button type="button" className="turn-button" disabled={turning} onClick={() => turn(false)} aria-label="Turn the page left">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M4 12a8 8 0 1 0 2.4-5.7" />
              <path d="M4 4v4.5h4.5" />
            </svg>
            Left
          </button>
          <button type="button" className="turn-button" disabled={turning} onClick={() => turn(true)} aria-label="Turn the page right">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ transform: "scaleX(-1)" }}>
              <path d="M4 12a8 8 0 1 0 2.4-5.7" />
              <path d="M4 4v4.5h4.5" />
            </svg>
            Right
          </button>
        </div>
      </div>
      {turned > 0 && !error && !turning && (
        <p className="small" style={{ marginTop: 8 }}>
          Once it&apos;s the right way up, tap &ldquo;Read this report again&rdquo; at the bottom.
        </p>
      )}
      {error && (
        <p role="alert" style={{ marginTop: 8, fontWeight: 700 }}>
          {error}
        </p>
      )}
    </div>
  );
}
