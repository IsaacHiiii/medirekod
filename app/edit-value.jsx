"use client";

import { useState } from "react";
import useUnsavedWarning from "./use-unsaved-warning";
import { displayValue, withUnit } from "@/lib/units";

// Edit one result row: value, unit, flag. The AI's original is kept and
// shown, so the correction is visible and the paper remains the reference.
// Opened by the row's pencil; onClose shuts it again (Cancel).
export default function EditValue({ reportId, r, onClose }) {
  // The value on its own: "19.8 %" starts as 19.8, the unit has its own box
  const start = r.value_as_printed == null ? "" : displayValue(r);
  const [value, setValue] = useState(start);
  const [unit, setUnit] = useState(r.unit_as_printed ?? "");
  const [flag, setFlag] = useState(r.flag ?? "");
  const [busy, setBusy] = useState(false);
  const reloadSaved = useUnsavedWarning(
    (value !== start || unit !== (r.unit_as_printed ?? "") || flag !== (r.flag ?? "")),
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
    reloadSaved();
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
            {withUnit(r.original_value.value_as_printed, r.original_value.unit_as_printed)}{" "}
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
          autoFocus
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
          onClick={onClose}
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
