"use client";

import { useState } from "react";
import useUnsavedWarning from "./use-unsaved-warning";

// On a flagged row: "I checked the paper" — either the paper shows no value
// (not done) or the person types what it actually says.
export default function ConfirmValue({ reportId, resultIndex }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const reloadSaved = useUnsavedWarning(editing && value.trim() !== "");

  async function submit(action, val) {
    setBusy(true);
    const res = await fetch("/api/confirm-value", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: reportId, resultIndex, action, value: val }),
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
      <input
        className="mono"
        style={{ fontSize: 18, padding: "8px 10px", border: "1px solid var(--border)", borderRadius: 6, background: "var(--paper)", flex: "1 1 100%", minWidth: 0, minHeight: 48 }}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Type what the paper says"
        autoFocus
      />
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
          setValue("");
        }}
      >
        Back
      </button>
    </form>
  );
}
