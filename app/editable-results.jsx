"use client";

import { useState } from "react";
import EditValue from "./edit-value";
import ConfirmValue from "./confirm-value";
import { tidyName, tidyHeading, rangeLabel, unitText, displayValue } from "@/lib/units";
import RangeBands from "./range-bands";

// ONE edit-mode toggle for the whole page, pinned to the top-right corner
// (next to the Back link). Off: clean reading view. On: every row in every
// section shows a pencil. The results render where the page places <div
// id="results-area">; the toggle floats above it.
export default function EditableResults({ id, pageCount, sections }) {
  const [editMode, setEditMode] = useState(false);

  return (
    <>
      <div
        style={{
          position: "fixed",
          top: 20,
          right: 24,
          zIndex: 20,
        }}
      >
        <button
          onClick={() => setEditMode((v) => !v)}
          aria-label={editMode ? "Turn off edit mode" : "Turn on edit mode"}
          title={editMode ? "Turn off edit mode" : "Turn on edit mode"}
          style={{
            border: editMode ? "2px solid var(--blue)" : "1px solid var(--border)",
            borderRadius: 6,
            background: editMode ? "var(--blue)" : "var(--sheet)",
            color: editMode ? "#fff" : "var(--blue)",
            fontSize: 17,
            fontWeight: 700,
            minHeight: 44,
            minWidth: 44,
            padding: "0 14px",
          }}
        >
          ✎ {editMode ? "Editing" : "Edit"}
        </button>
      </div>
      <div>
      {sections.map((section, si) => (
        <div key={si}>
          <h3
            style={{
              marginTop: si === 0 ? 0 : 20,
              marginBottom: 4,
              fontWeight: 800,
              fontSize: 18,
              paddingBottom: 4,
              borderBottom: "2px solid var(--ink)",
            }}
          >
            {tidyHeading(section.title)}
            {section.subtitle && (
              <span className="small" style={{ fontWeight: 400, marginLeft: 8 }}>
                {section.subtitle}
              </span>
            )}
          </h3>
          <div className="rows">
            {section.rows.map((r) => (
              <ResultRow
                key={r.index}
                r={r}
                id={id}
                pageCount={pageCount}
                editMode={editMode}
              />
            ))}
          </div>
        </div>
      ))}
      </div>
    </>
  );
}

function ResultRow({ r, id, pageCount, editMode }) {
  const unsure = !r.confident;
  const [editing, setEditing] = useState(false);
  return (
    <div className="row" style={unsure ? { borderLeft: "3px solid var(--ink)", paddingLeft: 12 } : null}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "center" }}>
        <span style={{ fontWeight: 700, flex: 1 }}>
          {/* one printed "120/70" line is two results: say which one */}
          {/^BP (systolic|diastolic)$/.test(r.standard_name) ? r.standard_name : tidyName(r.name_as_printed)}
        </span>
        <span className={`result-value${r.number == null ? " words" : ""}`}>
          {/* the number on its own (unit shown once, below); words as printed */}
          {(r.value_as_printed != null && displayValue(r)) || (
            <span className="small" style={{ color: "var(--ink)", fontWeight: 700 }}>
              no value read
            </span>
          )}
          {r.flag ? <span className="out-of-range"> {r.flag}</span> : null}
        </span>
        {editMode && (
          <button
            onClick={() => setEditing((v) => !v)}
            aria-label={`Edit ${r.name_as_printed}`}
            title={`Edit ${r.name_as_printed}`}
            style={{
              border: "1px solid var(--border)",
              borderRadius: 6,
              background: "var(--sheet)",
              color: "var(--blue)",
              fontSize: 16,
              minHeight: 36,
              minWidth: 36,
              lineHeight: 1,
              marginLeft: 4,
            }}
          >
            ✎
          </button>
        )}
      </div>
      <div className="small" style={{ marginTop: 2 }}>
        {[
          unitText(r),
          rangeLabel(r.range_as_printed),
        ]
          .filter(Boolean)
          .join(" · ")}
        {r.corrected_by_person ? (
          <span style={{ color: "var(--ink)", fontWeight: 700 }}>
            {" "}· corrected by you (AI read:{" "}
            <span className="mono">
              {r.original_value?.value_as_printed} {r.original_value?.unit_as_printed}
            </span>
            )
          </span>
        ) : r.added_by_person ? (
          <span style={{ color: "var(--ink)", fontWeight: 700 }}>
            {" "}· added by you
          </span>
        ) : r.verified_by_person ? (
          <span style={{ color: "var(--ink)", fontWeight: 700 }}>
            {" "}· you checked the paper
          </span>
        ) : unsure ? (
          <span style={{ color: "var(--ink)", fontWeight: 700 }}>
            {" "}· {r.check_reason || "the AI wasn't sure, check the page"}
          </span>
        ) : null}
      </div>
      <RangeBands text={r.range_as_printed} />
      <div style={{ marginTop: 4, display: "flex", gap: 12, alignItems: "center" }}>
        <a
          href={`/api/page/${id}/${r.page}`}
          target="_blank"
          rel="noreferrer"
          className="small"
        >
          {pageCount > 1 ? `See page ${r.page} ↗` : "See the original page ↗"}
        </a>
      </div>
      {editing && editMode && <EditValue reportId={id} r={r} />}
      {unsure && <ConfirmValue reportId={id} resultIndex={r.index} />}
    </div>
  );
}
