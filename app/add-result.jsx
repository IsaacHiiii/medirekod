"use client";

import { useState } from "react";
import useUnsavedWarning from "./use-unsaved-warning";

const input = {
  fontSize: 17,
  minHeight: 44,
  padding: "0 10px",
  border: "1px solid var(--border)",
  borderRadius: 6,
  background: "var(--paper)",
  color: "var(--ink)",
  fontFamily: "inherit",
};

// A row the AI skipped: the person types it from the paper. It is saved as
// "added by you", the same way a correction is shown as theirs.
export default function AddResult({ reportId, pageCount, headings, testNames }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [typed, setTyped] = useState(false);
  const allowLeave = useUnsavedWarning(open && typed);

  async function save(e) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setError("");
    const res = await fetch("/api/add-result", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: reportId,
        name: f.get("name"),
        value: f.get("value"),
        unit: f.get("unit"),
        range: f.get("range"),
        flag: f.get("flag"),
        page: Number(f.get("page")),
        heading: f.get("heading"),
      }),
    })
      .then((r) => r.json())
      .catch(() => ({ error: "Couldn't save. Check the app is running and try again." }));
    setBusy(false);
    if (res.error) {
      setError(res.error);
      return;
    }
    allowLeave();
    window.location.reload();
  }

  if (!open) {
    return (
      <button className="secondary-button" style={{ marginTop: 16 }} onClick={() => setOpen(true)}>
        Add a missing result
      </button>
    );
  }

  return (
    <form className="box" style={{ marginTop: 16, display: "grid", gap: 12 }} onSubmit={save} onChange={() => setTyped(true)}>
      <strong>Add a missing result</strong>
      <p className="small">For a line on the paper that isn&apos;t in the list above. Type it exactly as printed.</p>

      <label className="small" style={{ display: "grid", gap: 4 }}>
        Test name
        <input name="name" required list="known-tests" autoComplete="off" style={input} />
        <datalist id="known-tests">
          {testNames.map((n) => (
            <option key={n} value={n} />
          ))}
        </datalist>
      </label>
      <label className="small" style={{ display: "grid", gap: 4 }}>
        Result
        <input name="value" required className="mono" autoComplete="off" style={input} />
      </label>
      <label className="small" style={{ display: "grid", gap: 4 }}>
        Unit, if printed
        <input name="unit" className="mono" autoComplete="off" style={input} />
      </label>
      <label className="small" style={{ display: "grid", gap: 4 }}>
        Range, if printed
        <input name="range" className="mono" autoComplete="off" style={input} />
      </label>
      <label className="small" style={{ display: "grid", gap: 4 }}>
        Flag: H, L or *, or leave empty
        <input name="flag" className="mono" autoComplete="off" style={{ ...input, width: 80 }} />
      </label>
      {headings.length > 0 && (
        <label className="small" style={{ display: "grid", gap: 4 }}>
          Heading it is under on the paper
          <select name="heading" style={input} defaultValue={headings[headings.length - 1]}>
            {headings.map((h) => (
              <option key={h} value={h}>
                {h}
              </option>
            ))}
            <option value="">None of these</option>
          </select>
        </label>
      )}
      <label className="small" style={{ display: "grid", gap: 4 }}>
        Page
        <select name="page" style={{ ...input, width: 100 }} defaultValue={pageCount}>
          {Array.from({ length: pageCount }, (_, i) => (
            <option key={i + 1} value={i + 1}>
              {i + 1}
            </option>
          ))}
        </select>
      </label>

      {error && (
        <p role="alert" style={{ fontWeight: 700 }}>
          {error}
        </p>
      )}
      <div style={{ display: "flex", gap: 8 }}>
        <button className="primary-button" style={{ minHeight: 44, width: "auto", padding: "0 20px" }} disabled={busy}>
          {busy ? "Saving…" : "Save result"}
        </button>
        <button
          type="button"
          className="secondary-button"
          style={{ minHeight: 44, width: "auto", padding: "0 20px" }}
          onClick={() => {
            setOpen(false);
            setTyped(false);
          }}
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
