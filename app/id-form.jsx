"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

// My ID edit form: every section can be filled, marked "None", or left
// empty ("Not recorded"). Saved to the person's own row in Supabase.
// `suggestions` holds patient details printed on report headers: offered
// as one-tap fills, never applied automatically.
export default function IdForm({ initial, suggestions, children }) {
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
  const [dirty, setDirty] = useState(false); // typed something, not saved yet

  // Mark dirty on any change
  function set(field, value) {
    setDirty(true);
    setProfile((p) => ({ ...p, [field]: value }));
  }

  function setRow(listName, i, field, value) {
    setDirty(true);
    setProfile((p) => ({
      ...p,
      [listName]: p[listName].map((row, j) => (j === i ? { ...row, [field]: value } : row)),
    }));
  }

  // Warn before losing unsaved edits: closing the tab, and in-app
  // navigation (the form's own Cancel / back link are guarded below).
  useEffect(() => {
    const handler = (e) => {
      if (dirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  // Guarded navigation for the form's own exits
  function leave() {
    if (
      dirty &&
      !confirm(
        "You have unsaved changes. Leave without saving? Your edits will be lost."
      )
    ) {
      return;
    }
    router.push("/");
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
    setDirty(false); // saved: leaving after this is safe
    router.push("/");
    router.refresh();
  }

  return (
    <form onSubmit={submit}>
      <div className="top-bar">
        <a
          href="/"
          onClick={(e) => {
            if (dirty) {
              const ok = confirm(
                "You have unsaved changes. Leave without saving? Your edits will be lost."
              );
              if (!ok) {
                e.preventDefault();
                return;
              }
            }
            e.preventDefault();
            if (window.history.length > 1) window.history.back();
            else router.push("/");
          }}
          className="small"
        >
          ← My ID
        </a>
        <h2 style={{ marginTop: 0, border: "none", paddingBottom: 0, marginBottom: 0 }}>
          Edit my ID
        </h2>
      </div>
      <p className="small" style={{ marginTop: 4, marginBottom: 8 }}>
        Fill in what you know. Empty sections show as &quot;Not recorded&quot;.
      </p>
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
        <DateField
          label="Date of birth (DD/MM/YYYY)"
          value={profile.dob}
          onChange={(v) => set("dob", v)}
          hint={
            (suggestions?.age
              ? `Your reports print age ${suggestions.age.value}${suggestions.age.reports > 1 ? ` on ${suggestions.age.reports} reports` : ""}. Enter date of birth so the app can always work out the age.`
              : null) ||
            "Day, then month, then year, as on your reports."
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
        <button
          type="button"
          className="secondary-button"
          onClick={leave}
          disabled={saving}
        >
          Cancel
        </button>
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

// The browser's own date box shows the phone's region format (12/23/2026 on
// a US-set phone). Malaysia writes day first, so this is a typed DD/MM/YYYY
// box; the saved value stays YYYY-MM-DD.
function toIsoDate(text) {
  const m = text.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) return null;
  const iso = `${m[3]}-${m[2]}-${m[1]}`;
  const d = new Date(iso + "T00:00:00Z");
  if (isNaN(d) || d.toISOString().slice(0, 10) !== iso) return null; // 31/02 etc.
  if (iso > new Date().toISOString().slice(0, 10) || m[3] < "1900") return null;
  return iso;
}

function DateField({ label, value, onChange, hint }) {
  const [text, setText] = useState(value ? value.split("-").reverse().join("/") : "");
  const [left, setLeft] = useState(false); // left the box: now say what's wrong
  // Not while still typing: only a full date that can't be, or after leaving
  const bad = text !== "" && !toIsoDate(text) && (left || text.length === 10);
  function type(raw) {
    // Digits only, slashes added as you type: 05031975 -> 05/03/1975
    const d = raw.replace(/\D/g, "").slice(0, 8);
    const t = [d.slice(0, 2), d.slice(2, 4), d.slice(4)].filter(Boolean).join("/");
    setText(t);
    onChange(toIsoDate(t) || "");
  }
  return (
    <div className="row">
      <label htmlFor="dob" className="small">{label}</label>
      {hint && <div className="small" style={{ marginTop: 2 }}>{hint}</div>}
      <input
        id="dob"
        type="text"
        inputMode="numeric"
        autoComplete="bday"
        onBlur={() => setLeft(true)}
        onFocus={() => setLeft(false)}
        placeholder="DD/MM/YYYY"
        className="mono"
        aria-invalid={bad}
        aria-describedby={bad ? "dob-error" : undefined}
        style={{
          width: "100%",
          fontSize: 18,
          padding: "8px 10px",
          marginTop: 4,
          border: bad ? "2px solid var(--ink)" : "1px solid var(--border)",
          borderRadius: 6,
          background: "var(--paper)",
          color: "var(--ink)",
        }}
        value={text}
        onChange={(e) => type(e.target.value)}
      />
      {bad && (
        <div id="dob-error" className="small" style={{ color: "var(--ink)", fontWeight: 700, marginTop: 4 }}>
          Type the whole date, day first, like 05/03/1975.
        </div>
      )}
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
// The family's countries first, then the full international list A-Z.
const FAMILY_COUNTRIES = [
  { code: "+60", name: "Malaysia" },
  { code: "+65", name: "Singapore" },
  { code: "+66", name: "Thailand" },
];
const ALL_COUNTRIES = [
  { code: "+93", name: "Afghanistan" },
  { code: "+355", name: "Albania" },
  { code: "+213", name: "Algeria" },
  { code: "+376", name: "Andorra" },
  { code: "+244", name: "Angola" },
  { code: "+54", name: "Argentina" },
  { code: "+374", name: "Armenia" },
  { code: "+61", name: "Australia" },
  { code: "+43", name: "Austria" },
  { code: "+994", name: "Azerbaijan" },
  { code: "+973", name: "Bahrain" },
  { code: "+880", name: "Bangladesh" },
  { code: "+375", name: "Belarus" },
  { code: "+32", name: "Belgium" },
  { code: "+501", name: "Belize" },
  { code: "+229", name: "Benin" },
  { code: "+975", name: "Bhutan" },
  { code: "+591", name: "Bolivia" },
  { code: "+387", name: "Bosnia and Herzegovina" },
  { code: "+267", name: "Botswana" },
  { code: "+55", name: "Brazil" },
  { code: "+673", name: "Brunei" },
  { code: "+359", name: "Bulgaria" },
  { code: "+226", name: "Burkina Faso" },
  { code: "+257", name: "Burundi" },
  { code: "+855", name: "Cambodia" },
  { code: "+237", name: "Cameroon" },
  { code: "+1", name: "Canada" },
  { code: "+238", name: "Cape Verde" },
  { code: "+236", name: "Central African Republic" },
  { code: "+235", name: "Chad" },
  { code: "+56", name: "Chile" },
  { code: "+86", name: "China" },
  { code: "+57", name: "Colombia" },
  { code: "+242", name: "Congo" },
  { code: "+243", name: "Congo (Democratic Republic)" },
  { code: "+506", name: "Costa Rica" },
  { code: "+385", name: "Croatia" },
  { code: "+53", name: "Cuba" },
  { code: "+357", name: "Cyprus" },
  { code: "+420", name: "Czech Republic" },
  { code: "+45", name: "Denmark" },
  { code: "+253", name: "Djibouti" },
  { code: "+1809", name: "Dominican Republic" },
  { code: "+593", name: "Ecuador" },
  { code: "+20", name: "Egypt" },
  { code: "+503", name: "El Salvador" },
  { code: "+240", name: "Equatorial Guinea" },
  { code: "+291", name: "Eritrea" },
  { code: "+372", name: "Estonia" },
  { code: "+251", name: "Ethiopia" },
  { code: "+679", name: "Fiji" },
  { code: "+358", name: "Finland" },
  { code: "+33", name: "France" },
  { code: "+241", name: "Gabon" },
  { code: "+220", name: "Gambia" },
  { code: "+995", name: "Georgia" },
  { code: "+49", name: "Germany" },
  { code: "+233", name: "Ghana" },
  { code: "+30", name: "Greece" },
  { code: "+502", name: "Guatemala" },
  { code: "+224", name: "Guinea" },
  { code: "+245", name: "Guinea-Bissau" },
  { code: "+592", name: "Guyana" },
  { code: "+509", name: "Haiti" },
  { code: "+504", name: "Honduras" },
  { code: "+852", name: "Hong Kong" },
  { code: "+36", name: "Hungary" },
  { code: "+354", name: "Iceland" },
  { code: "+91", name: "India" },
  { code: "+62", name: "Indonesia" },
  { code: "+98", name: "Iran" },
  { code: "+964", name: "Iraq" },
  { code: "+353", name: "Ireland" },
  { code: "+972", name: "Israel" },
  { code: "+39", name: "Italy" },
  { code: "+225", name: "Ivory Coast" },
  { code: "+1876", name: "Jamaica" },
  { code: "+81", name: "Japan" },
  { code: "+962", name: "Jordan" },
  { code: "+7", name: "Kazakhstan" },
  { code: "+254", name: "Kenya" },
  { code: "+850", name: "North Korea" },
  { code: "+82", name: "South Korea" },
  { code: "+965", name: "Kuwait" },
  { code: "+996", name: "Kyrgyzstan" },
  { code: "+856", name: "Laos" },
  { code: "+371", name: "Latvia" },
  { code: "+961", name: "Lebanon" },
  { code: "+266", name: "Lesotho" },
  { code: "+231", name: "Liberia" },
  { code: "+218", name: "Libya" },
  { code: "+423", name: "Liechtenstein" },
  { code: "+370", name: "Lithuania" },
  { code: "+352", name: "Luxembourg" },
  { code: "+853", name: "Macau" },
  { code: "+389", name: "North Macedonia" },
  { code: "+261", name: "Madagascar" },
  { code: "+265", name: "Malawi" },
  { code: "+960", name: "Maldives" },
  { code: "+223", name: "Mali" },
  { code: "+356", name: "Malta" },
  { code: "+230", name: "Mauritius" },
  { code: "+52", name: "Mexico" },
  { code: "+373", name: "Moldova" },
  { code: "+377", name: "Monaco" },
  { code: "+976", name: "Mongolia" },
  { code: "+382", name: "Montenegro" },
  { code: "+212", name: "Morocco" },
  { code: "+258", name: "Mozambique" },
  { code: "+95", name: "Myanmar" },
  { code: "+264", name: "Namibia" },
  { code: "+977", name: "Nepal" },
  { code: "+31", name: "Netherlands" },
  { code: "+64", name: "New Zealand" },
  { code: "+505", name: "Nicaragua" },
  { code: "+227", name: "Niger" },
  { code: "+234", name: "Nigeria" },
  { code: "+47", name: "Norway" },
  { code: "+968", name: "Oman" },
  { code: "+92", name: "Pakistan" },
  { code: "+680", name: "Palau" },
  { code: "+970", name: "Palestine" },
  { code: "+507", name: "Panama" },
  { code: "+675", name: "Papua New Guinea" },
  { code: "+595", name: "Paraguay" },
  { code: "+51", name: "Peru" },
  { code: "+63", name: "Philippines" },
  { code: "+48", name: "Poland" },
  { code: "+351", name: "Portugal" },
  { code: "+974", name: "Qatar" },
  { code: "+40", name: "Romania" },
  { code: "+7", name: "Russia" },
  { code: "+250", name: "Rwanda" },
  { code: "+966", name: "Saudi Arabia" },
  { code: "+221", name: "Senegal" },
  { code: "+248", name: "Seychelles" },
  { code: "+232", name: "Sierra Leone" },
  { code: "+65", name: "Singapore" },
  { code: "+421", name: "Slovakia" },
  { code: "+386", name: "Slovenia" },
  { code: "+677", name: "Solomon Islands" },
  { code: "+252", name: "Somalia" },
  { code: "+27", name: "South Africa" },
  { code: "+211", name: "South Sudan" },
  { code: "+94", name: "Sri Lanka" },
  { code: "+249", name: "Sudan" },
  { code: "+597", name: "Suriname" },
  { code: "+46", name: "Sweden" },
  { code: "+41", name: "Switzerland" },
  { code: "+963", name: "Syria" },
  { code: "+886", name: "Taiwan" },
  { code: "+992", name: "Tajikistan" },
  { code: "+255", name: "Tanzania" },
  { code: "+66", name: "Thailand" },
  { code: "+228", name: "Togo" },
  { code: "+676", name: "Tonga" },
  { code: "+216", name: "Tunisia" },
  { code: "+90", name: "Turkey" },
  { code: "+993", name: "Turkmenistan" },
  { code: "+256", name: "Uganda" },
  { code: "+380", name: "Ukraine" },
  { code: "+971", name: "United Arab Emirates" },
  { code: "+44", name: "United Kingdom" },
  { code: "+1", name: "United States" },
  { code: "+598", name: "Uruguay" },
  { code: "+998", name: "Uzbekistan" },
  { code: "+678", name: "Vanuatu" },
  { code: "+58", name: "Venezuela" },
  { code: "+84", name: "Vietnam" },
  { code: "+967", name: "Yemen" },
  { code: "+260", name: "Zambia" },
  { code: "+263", name: "Zimbabwe" },
];
const COUNTRIES = [...FAMILY_COUNTRIES, ...ALL_COUNTRIES];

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
      {/* Stacked, full width: side by side, "Malaysia (+60)" and the number
          don't both fit on a phone */}
      <div style={{ display: "grid", gap: 8, marginTop: 4 }}>
        <select
          aria-label="Country"
          style={{
            fontSize: 18,
            padding: "8px 10px",
            border: "1px solid var(--border)",
            borderRadius: 6,
            background: "var(--paper)",
            color: "var(--ink)",
            fontFamily: "inherit",
            width: "100%",
            minHeight: 48,
          }}
          value={code}
          onChange={(e) => {
            setCode(e.target.value);
            combine(e.target.value, local);
          }}
        >
          <option value="">Country…</option>
          {COUNTRIES.map((c, i) => (
            <option key={c.code + c.name + i} value={c.code}>
              {c.name} ({c.code})
            </option>
          ))}
        </select>
        <input
          className="mono"
          type="tel"
          aria-label="Phone number, without the country code"
          style={{
            width: "100%",
            minHeight: 48,
            fontSize: 18,
            padding: "8px 10px",
            border: "1px solid var(--border)",
            borderRadius: 6,
            background: "var(--paper)",
            color: "var(--ink)",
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
