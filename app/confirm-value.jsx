"use client";

import { useState } from "react";
import useUnsavedWarning from "./use-unsaved-warning";

// On a flagged row: "I checked the paper" — either the paper shows no value
// (not done) or the person corrects the result and its unit, starting from
// what the AI read.
const field = { fontSize: 18, padding: "8px 10px", border: "1px solid var(--border)", borderRadius: 6, background: "var(--paper)", minWidth: 0, minHeight: 48 };

export default function ConfirmValue({ reportId, resultIndex, value: read = "", unit: readUnit = "" }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(read ?? "");
  const [unit, setUnit] = useState(readUnit ?? "");
  const [busy, setBusy] = useState(false);
  const reloadSaved = useUnsavedWarning(editing && (value !== (read ?? "") || unit !== (readUnit ?? "")));

  async function submit(action, val) {
    setBusy(true);
    const res = await fetch("/api/confirm-value", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: reportId, resultIndex, action, value: val, unit: action === "value" ? unit.trim() : undefined }),
    }).then((r) => r.json());
    setBusy(false);
    if (res.error) {
      alert(res.error);
      return;
    }
    reloadSaved();
  }

  if (!editing) {
    return (
      <div style={{ marginTop: 10, display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button
          className="primary-button"
          style={{ minHeight: 48, width: "auto", padding: "0 16px", fontSize: 15 }}
          disabled={busy}
          onClick={() => submit("ok")}
        >
          Yes, it&apos;s right
        </button>
        <button
          className="secondary-button"
          style={{ minHeight: 48, width: "auto", padding: "0 16px", fontSize: 15 }}
          disabled={busy}
          onClick={() => setEditing(true)}
        >
          No, change it
        </button>
        <button
          className="secondary-button"
          style={{ minHeight: 48, width: "auto", padding: "0 16px", fontSize: 15 }}
          disabled={busy}
          onClick={() => submit("blank")}
        >
          The paper shows no value
        </button>
      </div>
    );
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (value.trim()) submit("value", value.trim());
      }}
      style={{ marginTop: 6, display: "flex", flexWrap: "wrap", gap: 8 }}
    >
      <p className="small" style={{ flex: "1 1 100%" }}>Change what's different on the paper.</p>
      <label className="small" style={{ flex: "2 1 140px", display: "grid", gap: 4 }}>
        Result
        <input
          className="mono"
          style={field}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          autoFocus
        />
      </label>
      <label className="small" style={{ flex: "1 1 100px", display: "grid", gap: 4 }}>
        Unit
        <input className="mono" style={field} value={unit} onChange={(e) => setUnit(e.target.value)} />
      </label>
      <button className="primary-button" style={{ minHeight: 48, flex: 1, padding: "0 16px" }} disabled={busy}>
        Save
      </button>
      <button
        type="button"
        className="secondary-button"
        style={{ minHeight: 48, flex: 1, padding: "0 16px" }}
        disabled={busy}
        onClick={() => {
          setEditing(false);
          setValue(read ?? "");
          setUnit(readUnit ?? "");
        }}
      >
        Back
      </button>
    </form>
  );
}
