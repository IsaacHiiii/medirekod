"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

// My ID edit form: every section can be filled, marked "None", or left
// empty ("Not recorded"). Saved to private/my-id.json on the laptop.
export default function IdForm({ initial }) {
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
      <div className="rows">
        <Field label="Name" value={profile.name} onChange={(v) => set("name", v)} />
        <Field
          label="Date of birth"
          type="date"
          value={profile.dob}
          onChange={(v) => set("dob", v)}
        />
        <SelectField
          label="Sex"
          value={profile.sex}
          options={["", "Male", "Female"]}
          onChange={(v) => set("sex", v)}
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
        <Field
          label="Phone"
          type="tel"
          mono
          value={profile.emergencyPhone}
          onChange={(v) => set("emergencyPhone", v)}
        />
      </div>

      <h2>More about me</h2>
      <div className="rows">
        <Field label="My clinics" value={profile.clinics} onChange={(v) => set("clinics", v)} />
        <Field label="Family history" value={profile.familyHistory} onChange={(v) => set("familyHistory", v)} />
        <Field label="Blood type" value={profile.bloodType} onChange={(v) => set("bloodType", v)} mono />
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

function Field({ label, value, onChange, type = "text", mono = false }) {
  return (
    <div className="row">
      <span className="small">{label}</span>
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

function SelectField({ label, value, onChange, options }) {
  return (
    <div className="row">
      <span className="small">{label}</span>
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
