"use client";

// Remove this report: deletes the report and its values. The original
// paper is untouched; re-adding it later works.
export default function DeleteReport({ id }) {
  const [confirming, setConfirming] = useState(false);

  async function remove() {
    const res = await fetch("/api/delete-report", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    }).then((r) => r.json());
    if (res.error) {
      alert(res.error);
      return;
    }
    window.location.href = "/reports";
  }

  if (!confirming) {
    return (
      <button
        className="small"
        style={{
          background: "none",
          border: "none",
          padding: 0,
          color: "var(--muted)",
          textDecoration: "underline",
        }}
        onClick={() => setConfirming(true)}
      >
        Remove this report
      </button>
    );
  }
  return (
    <div className="box" style={{ marginTop: 12, borderColor: "var(--orange)" }}>
      <strong>Remove this report and its {`values`}?</strong>
      <p className="small" style={{ marginTop: 4 }}>
        The original paper is untouched. This can&apos;t be undone in the app.
      </p>
      <div style={{ marginTop: 10, display: "flex", gap: 12 }}>
        <button className="primary-button" style={{ minHeight: 48, background: "var(--orange)" }} onClick={remove}>
          Yes, remove it
        </button>
        <button className="secondary-button" style={{ minHeight: 48 }} onClick={() => setConfirming(false)}>
          Keep it
        </button>
      </div>
    </div>
  );
}

import { useState } from "react";
