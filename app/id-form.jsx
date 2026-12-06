"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

// My ID edit form: every section can be filled, marked "None", or left
// empty ("Not recorded"). Saved to private/my-id.json on the laptop.
// `suggestions` holds patient details printed on report headers: offered
// as one-tap fills, never applied automatically.
export default function IdForm({ initial, suggestions }) {
  const router = useRouter();
  const [profile, setProfile] = useState(
    initial || {
      name: "",
      dob: "",
      sex: "",
      allergies: [{ what: "", reaction: "" }],
      medicines: [{ name: "", for: "", since: "" }],
      conditions: [{ what: "", year: "" }],
      stays: [{ year: "", what: "", where: "" }],
      implants: "",
      emergencyName: "",
      emergencyPhone: "",
      clinics: "",
      familyHistory: "",
      bloodType: "",
      noneFlags: {},
    }
  );
  const [saving, setSaving] = useState(false);

  function set(field, value) {
    setProfile((p) => ({ ...p, [field]: value }));
  }

  function setRow(listName, i, field, value) {
    setProfile((p) => ({
      ...p,
      [listName]: p[listName].map((row, j) => (j === i ? { ...row, [field]: value } : row)),
    }));
  }

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    const res = await fetch("/api/id", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ profile }),
    }).then((r) => r.json());
    setSaving(false);
    if (res.error) {
      alert(res.error);
      return;
    }
    router.push("/");
    router.refresh();
  }

  return (
    <form onSubmit={submit}>
      <h2 style={{ marginTop: 8 }}>About me</h2>
      {suggestions && Object.keys(suggestions).length > 0 && (
        <p className="small" style={{ marginBottom: 8 }}>
          Some reports print your details — anything they printed is offered
          below. Tap to fill it in. Nothing is filled in automatically.
        </p>
      )}
      <div className="rows">
        <Field
          label="Name"
          value={profile.name}
          onChange={(v) => set("name", v)}
          suggestion={suggestions?.name}
          onApplySuggestion={(v) => set("name", v)}
        />
        <Field
          label="Date of birth (DD/MM/YYYY)"
          type="date"
          value={profile.dob}
          onChange={(v) => set("dob", v)}
          hint={
            (suggestions?.age
              ? `Your reports print age ${suggestions.age.value}${suggestions.age.reports > 1 ? ` on ${suggestions.age.reports} reports` : ""}. Enter date of birth so the app can always work out the age.`
              : null) ||
            "Type the date as day, then month, then year — like on your reports."
          }
        />
        <SelectField
          label="Sex"
          value={profile.sex}
          options={["", "Male", "Female"]}
          onChange={(v) => set("sex", v)}
          suggestion={suggestions?.sex}
        />
      </div>

      <ListSection
        title="Allergic to"
        hint="Each allergy with what happens"
        rows={profile.allergies}
        render={(row, i) => (
          <>
            <Field label="Allergy" value={row.what} onChange={(v) => setRow("allergies", i, "what", v)} />
            <Field label="What happens" value={row.reaction} onChange={(v) => setRow("allergies", i, "reaction", v)} />
          </>
        )}
        onToggleNone={() => set("noneFlags", { ...profile.noneFlags, allergies: !profile.noneFlags.allergies })}
        isNone={profile.noneFlags.allergies}
        noneLabel="I don't have any"
        onChangeRows={(rows) => set("allergies", rows)}
      />

      <ListSection
        title="Medicines I take"
        hint="Medicines and supplements, with what each is for"
        rows={profile.medicines}
        render={(row, i) => (
          <>
            <Field label="Name and strength" value={row.name} onChange={(v) => setRow("medicines", i, "name", v)} />
            <Field label="What it's for" value={row.for} onChange={(v) => setRow("medicines", i, "for", v)} />
            <Field label="Since when" value={row.since} onChange={(v) => setRow("medicines", i, "since", v)} />
          </>
        )}
        onToggleNone={() => set("noneFlags", { ...profile.noneFlags, medicines: !profile.noneFlags.medicines })}
        isNone={profile.noneFlags.medicines}
        noneLabel="I don't take any"
        onChangeRows={(rows) => set("medicines", rows)}
      />

      <ListSection
        title="Health conditions"
        hint="As you or your doctor gave them"
        rows={profile.conditions}
        render={(row, i) => (
          <>
            <Field label="Condition" value={row.what} onChange={(v) => setRow("conditions", i, "what", v)} />
            <Field label="Since" value={row.year} onChange={(v) => setRow("conditions", i, "year", v)} />
          </>
        )}
        onToggleNone={() => set("noneFlags", { ...profile.noneFlags, conditions: !profile.noneFlags.conditions })}
        isNone={profile.noneFlags.conditions}
        noneLabel="I don't have any"
        onChangeRows={(rows) => set("conditions", rows)}
      />

      <ListSection
        title="Operations and hospital stays"
        hint="Year, what happened, where"
        rows={profile.stays}
        render={(row, i) => (
          <>
            <Field label="Year" value={row.year} onChange={(v) => setRow("stays", i, "year", v)} />
            <Field label="What happened" value={row.what} onChange={(v) => setRow("stays", i, "what", v)} />
            <Field label="Where" value={row.where} onChange={(v) => setRow("stays", i, "where", v)} />
          </>
        )}
        onToggleNone={() => set("noneFlags", { ...profile.noneFlags, stays: !profile.noneFlags.stays })}
        isNone={profile.noneFlags.stays}
        noneLabel="I don't have any"
        onChangeRows={(rows) => set("stays", rows)}
      />

      <h2>Implants and devices</h2>
      <div className="rows">
        <Field
          label="e.g. pacemaker, stent, joint replacement"
          value={profile.implants}
          onChange={(v) => set("implants", v)}
        />
        <div className="row">
          <label style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 17 }}>
            <input
              type="checkbox"
              checked={!!profile.noneFlags.implants}
              onChange={() => set("noneFlags", { ...profile.noneFlags, implants: !profile.noneFlags.implants })}
            />
            None
          </label>
        </div>
      </div>

      <h2>If something happens, call</h2>
      <div className="rows">
        <Field label="Name" value={profile.emergencyName} onChange={(v) => set("emergencyName", v)} />
        <PhoneField value={profile.emergencyPhone} onChange={(v) => set("emergencyPhone", v)} />
      </div>

      <h2>More about me</h2>
      <div className="rows">
        <Field label="My clinics" value={profile.clinics} onChange={(v) => set("clinics", v)} />
        <Field label="Family history" value={profile.familyHistory} onChange={(v) => set("familyHistory", v)} />
        <Field label="Blood type" value={profile.bloodType} onChange={(v) => set("bloodType", v)} mono suggestion={suggestions?.blood_type} onApplySuggestion={(v) => set("bloodType", v)} />
      </div>

      <div style={{ marginTop: 24, display: "grid", gap: 12 }}>
        <button className="primary-button" disabled={saving}>
          {saving ? "Saving…" : "Save my ID"}
        </button>
        <a className="secondary-button" href="/">
          Cancel
        </a>
      </div>
    </form>
  );
}

function Field({ label, value, onChange, type = "text", mono = false, suggestion, onApplySuggestion, hint }) {
  return (
    <div className="row">
      <span className="small">{label}</span>
      {hint && <div className="small" style={{ color: "var(--muted)", marginTop: 2 }}>{hint}</div>}
      {suggestion && (!value || value === "") && (
        <SuggestionChip suggestion={suggestion} onApply={onApplySuggestion} />
      )}
      <input
        type={type}
        className={mono ? "mono" : ""}
        style={{
          width: "100%",
          fontSize: 18,
          padding: "8px 10px",
          marginTop: 4,
          border: "1px solid var(--border)",
          borderRadius: 6,
          background: "var(--paper)",
          color: "var(--ink)",
          fontFamily: "inherit",
        }}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

// One-tap fill: the value printed on the reports, shown as written
function SuggestionChip({ suggestion, onApply }) {
  if (!onApply) return null;
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 4 }}>
      {[suggestion.value, ...suggestion.alternatives].map((v) => (
        <button
          key={v}
          type="button"
          onClick={() => onApply(v)}
          style={{
            border: "2px solid var(--blue)",
            borderRadius: 6,
            background: "var(--sheet)",
            color: "var(--blue)",
            fontWeight: 700,
            fontSize: 15,
            padding: "6px 12px",
            minHeight: 44,
          }}
        >
          {v}
        </button>
      ))}
      <span className="small" style={{ alignSelf: "center" }}>
        printed on {suggestion.reports} report{suggestion.reports === 1 ? "" : "s"} — tap to fill
      </span>
    </div>
  );
}

function SelectField({ label, value, onChange, options, suggestion }) {
  return (
    <div className="row">
      <span className="small">{label}</span>
      {suggestion && (!value || value === "") && (
        <div style={{ display: "flex", gap: 6, marginTop: 4, alignItems: "center" }}>
          <button
            type="button"
            onClick={() => onChange(suggestion.value)}
            style={{
              border: "2px solid var(--blue)",
              borderRadius: 6,
              background: "var(--sheet)",
              color: "var(--blue)",
              fontWeight: 700,
              fontSize: 15,
              padding: "6px 12px",
              minHeight: 44,
            }}
          >
            {suggestion.value}
          </button>
          <span className="small">
            printed on {suggestion.reports} report{suggestion.reports === 1 ? "" : "s"} — tap to fill
          </span>
        </div>
      )}
      <select
        style={{
          width: "100%",
          fontSize: 18,
          padding: "8px 10px",
          marginTop: 4,
          border: "1px solid var(--border)",
          borderRadius: 6,
          background: "var(--paper)",
          color: "var(--ink)",
          fontFamily: "inherit",
        }}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {options.map((o) => (
          <option key={o} value={o}>
            {o || "—"}
          </option>
        ))}
      </select>
    </div>
  );
}

function ListSection({
  title,
  hint,
  rows,
  render,
  onToggleNone,
  isNone,
  noneLabel,
  onChangeRows,
}) {
  return (
    <>
      <h2>{title}</h2>
      <p className="small" style={{ marginTop: -4, marginBottom: 8 }}>
        {hint}
      </p>
      {isNone ? (
        <div className="rows">
          <div className="row" style={{ fontWeight: 700 }}>
            None
          </div>
        </div>
      ) : (
        <div className="rows">
          {rows.map((row, i) => (
            <div className="row" key={i}>
              {render(row, i)}
              {rows.length > 1 && (
                <button
                  type="button"
                  className="small"
                  style={{ marginTop: 6, color: "var(--blue)", background: "none", border: "none", padding: 0 }}
                  onClick={() => onChangeRows(rows.filter(((_, j) => j !== i)))}
                >
                  Remove
                </button>
              )}
            </div>
          ))}
          <button
            type="button"
            className="row"
            style={{
              width: "100%",
              color: "var(--blue)",
              background: "none",
              border: "none",
              fontSize: 17,
              textAlign: "left",
            }}
            onClick={() => onChangeRows([...rows, {}])}
          >
            + Add another
          </button>
        </div>
      )}
      <label
        className="small"
        style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 8, color: "var(--muted)" }}
      >
        <input type="checkbox" checked={!!isNone} onChange={onToggleNone} />
        {noneLabel}
      </label>
    </>
  );
}

// Country code dropdown + local number box. Stored as one combined string
// ("+60 12-345 6789") so My ID and Show doctor show it exactly as chosen.
const COUNTRIES = [
  { code: "+60", name: "Malaysia" },
  { code: "+65", name: "Singapore" },
  { code: "+66", name: "Thailand" },
  { code: "+61", name: "Australia" },
  { code: "+44", name: "United Kingdom" },
  { code: "+91", name: "India" },
  { code: "+86", name: "China" },
  { code: "+62", name: "Indonesia" },
  { code: "+63", name: "Philippines" },
  { code: "+1", name: "United States / Canada" },
];

function PhoneField({ value, onChange }) {
  // Split an existing "+60 12-345 6789" back into code + local part
  const match = /^(\+\d{1,3})\s*(.*)$/.exec((value || "").trim());
  const initialCode = match ? match[1] : "";
  const initialLocal = match ? match[2] : "";
  const [code, setCode] = useState(
    COUNTRIES.some((c) => c.code === initialCode)
      ? initialCode
      : match
        ? initialCode // a code we don't list: keep it, show as "other"
        : ""
  );
  const [local, setLocal] = useState(initialLocal);

  function combine(nextCode, nextLocal) {
    onChange(
      nextCode && nextLocal.trim() ? `${nextCode} ${nextLocal.trim()}` : ""
    );
  }

  return (
    <div className="row">
      <span className="small">Phone</span>
      <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
        <select
          className="mono"
          style={{
            fontSize: 16,
            padding: "8px 10px",
            border: "1px solid var(--border)",
            borderRadius: 6,
            background: "var(--paper)",
            color: "var(--ink)",
            fontFamily: "inherit",
            minWidth: 130,
          }}
          value={code}
          onChange={(e) => {
            setCode(e.target.value);
            combine(e.target.value, local);
          }}
        >
          <option value="">Country…</option>
          {COUNTRIES.map((c) => (
            <option key={c.code} value={c.code}>
              {c.name} ({c.code})
            </option>
          ))}
        </select>
        <input
          className="mono"
          type="tel"
          style={{
            fontSize: 18,
            padding: "8px 10px",
            border: "1px solid var(--border)",
            borderRadius: 6,
            background: "var(--paper)",
            color: "var(--ink)",
            flex: 1,
          }}
          placeholder="12-345 6789"
          value={local}
          onChange={(e) => {
            setLocal(e.target.value);
            combine(code, e.target.value);
          }}
        />
      </div>
      <p className="small" style={{ color: "var(--muted)", marginTop: 4 }}>
        Pick the country, then type the number without the code.
      </p>
    </div>
  );
}
