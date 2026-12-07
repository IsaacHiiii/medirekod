"use client";

import { useState } from "react";
import useUnsavedWarning from "./use-unsaved-warning";

// Edit one result row: value, unit, flag. The AI's original is kept and
// shown, so the correction is visible and the paper remains the reference.
export default function EditValue({ reportId, r }) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(r.value_as_printed ?? "");
  const [unit, setUnit] = useState(r.unit_as_printed ?? "");
  const [flag, setFlag] = useState(r.flag ?? "");
  const [busy, setBusy] = useState(false);
  const allowLeave = useUnsavedWarning(
    open &&
      (value !== (r.value_as_printed ?? "") || unit !== (r.unit_as_printed ?? "") || flag !== (r.flag ?? "")),
    "edit"
  );

  async function save() {
    setBusy(true);
    const res = await fetch("/api/edit-value", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: reportId,
        resultIndex: r.index,
        value: value.trim(),
        unit: unit.trim(),
        flag: flag.trim(),
      }),
    }).then((res) => res.json());
    setBusy(false);
    if (res.error) {
      alert(res.error);
      return;
    }
    allowLeave();
    window.location.reload();
  }

  if (!open) {
    return (
      <button
        className="small"
        style={{
          background: "none",
          border: "none",
          padding: 0,
          color: "var(--blue)",
          textDecoration: "underline",
        }}
        onClick={() => setOpen(true)}
      >
        Edit
      </button>
    );
  }
  return (
    <div
      className="box"
      style={{ marginTop: 8, display: "grid", gap: 8 }}
    >
      {r.original_value && (
        <p className="small">
          AI originally read:{" "}
          <span className="mono">
            {r.original_value.value_as_printed} {r.original_value.unit_as_printed}{" "}
            {r.original_value.flag}
          </span>
        </p>
      )}
      <label className="small" style={{ display: "grid", gap: 4 }}>
        Value
        <input
          className="mono"
          style={{ fontSize: 18, padding: "8px 10px", border: "1px solid var(--border)", borderRadius: 6, background: "var(--paper)" }}
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
      </label>
      <label className="small" style={{ display: "grid", gap: 4 }}>
        Unit
        <input
          className="mono"
          style={{ fontSize: 16, padding: "8px 10px", border: "1px solid var(--border)", borderRadius: 6, background: "var(--paper)" }}
          value={unit}
          onChange={(e) => setUnit(e.target.value)}
        />
      </label>
      <label className="small" style={{ display: "grid", gap: 4 }}>
        Flag: H, L or *, or leave empty
        <input
          className="mono"
          style={{ fontSize: 16, padding: "8px 10px", border: "1px solid var(--border)", borderRadius: 6, background: "var(--paper)", width: 80 }}
          value={flag}
          onChange={(e) => setFlag(e.target.value)}
        />
      </label>
      <div style={{ display: "flex", gap: 8 }}>
        <button
          className="primary-button"
          style={{ minHeight: 44, width: "auto", padding: "0 20px" }}
          disabled={busy || !value.trim()}
          onClick={save}
        >
          Save correction
        </button>
        <button
          className="secondary-button"
          style={{ minHeight: 44, width: "auto", padding: "0 20px" }}
          onClick={() => setOpen(false)}
        >
          Cancel
        </button>
      </div>
      <p className="small" style={{ color: "var(--muted)" }}>
        Type what the paper says. The AI&apos;s first reading is kept too.
      </p>
    </div>
  );
}
