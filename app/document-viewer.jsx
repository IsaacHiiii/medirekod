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
      <div style={{ marginTop: 8, display: "flex", gap: 8 }}>
        <button className="secondary-button" style={{ minHeight: 48, fontSize: 16 }} disabled={turning} onClick={() => turn(false)}>
          ↺ Turn left
        </button>
        <button className="secondary-button" style={{ minHeight: 48, fontSize: 16 }} disabled={turning} onClick={() => turn(true)}>
          Turn right ↻
        </button>
      </div>
      {turning && (
        <p role="status" className="small" style={{ marginTop: 8 }}>
          Turning the page…
        </p>
      )}
      {error && (
        <p role="alert" style={{ marginTop: 8, fontWeight: 700 }}>
          {error}
        </p>
      )}
      {turned > 0 && !error && !turning && (
        <p role="status" className="small" style={{ marginTop: 8 }}>
          Turned. Once the page is the right way up, tap &quot;Read this report again&quot; at the bottom so it&apos;s read
          the right way.
        </p>
      )}
    </div>
  );
}
