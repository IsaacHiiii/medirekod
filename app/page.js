import Link from "next/link";
import { tidyCase } from "@/lib/units";
import TabBar from "./TabBar";
import LogOut from "./log-out";
import IdForm from "./id-form";
import { loadId } from "@/lib/id";
import { allResults } from "@/lib/results";

export const dynamic = "force-dynamic";

function age(dob) {
  if (!dob) return null;
  const d = new Date(dob + "T00:00:00+08:00");
  if (isNaN(d)) return null;
  const now = new Date();
  let a = now.getFullYear() - d.getFullYear();
  const m = now.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < d.getDate())) a--;
  return a >= 0 && a < 130 ? a : null;
}

// Sections the person ticked as "None": hidden, and named once in one line
const NONE_LABELS = {
  allergies: "allergies",
  medicines: "medicines",
  conditions: "health conditions",
  stays: "operations and hospital stays",
  implants: "implants and devices",
};
function noneList(profile) {
  return Object.keys(NONE_LABELS)
    .filter((k) => profile.noneFlags?.[k])
    .map((k) => NONE_LABELS[k]);
}

function rows(list, none) {
  if (none) return null;
  const filled = (list || []).filter((r) => Object.values(r).some((v) => v && String(v).trim()));
  return filled.length > 0 ? filled : null;
}

export default async function MyIdPage() {
  const profile = await loadId();
  const results = await allResults();
  const years =
    results.length > 0
      ? `${results[0].reportDate?.slice(0, 4)} to ${results[results.length - 1].reportDate?.slice(0, 4)}`
      : null;

  return (
    <div className="page">
      <div className="top-bar">
        <h1>My ID</h1>
        {profile && (
          <Link href="/id/edit" className="secondary-button edit-button">
            Edit
          </Link>
        )}
      </div>

      {profile ? (
        <>
          <div className="box id-card">
            <p className="id-name">{profile.name ? tidyCase(profile.name) : "Name not recorded"}</p>
            <dl className="id-facts">
              <div>
                <dt className="small">Age</dt>
                <dd className="mono">{age(profile.dob) ?? "Not recorded"}</dd>
              </div>
              <div>
                <dt className="small">Sex</dt>
                <dd>{profile.sex || "Not recorded"}</dd>
              </div>
            </dl>
          </div>

          <div style={{ marginTop: 16 }}>
            <Link className="primary-button" href="/show-doctor">
              <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <rect x="6" y="2.5" width="12" height="19" rx="2.5" />
                <line x1="10.5" y1="18" x2="13.5" y2="18" />
              </svg>
              Show this to a doctor
            </Link>
          </div>


          {!profile.noneFlags?.allergies && (
            <>
            <section className="strong-box allergy-card" aria-labelledby="allergic-to">
              <h2 id="allergic-to">Allergic to</h2>
              {rows(profile.allergies, profile.noneFlags?.allergies) ? (
                rows(profile.allergies).map((a, i) => (
                  <div key={i} style={i > 0 ? { marginTop: 12 } : null}>
                    <p className="allergy-name">{a.what}</p>
                    {a.reaction && <p>What happens: {a.reaction}</p>}
                  </div>
                ))
              ) : (
                <p className="small">Not recorded</p>
              )}
            </section>
            </>
          )}

          {!profile.noneFlags?.medicines && (
            <>
            <h2>Medicines I take</h2>
            {rows(profile.medicines, profile.noneFlags?.medicines) ? (
              <div className="rows">
                {rows(profile.medicines).map((m, i) => (
                  <div className="row" key={i}>
                    <strong style={{ fontSize: 19 }}>{m.name}</strong>
                    <div className="small">
                      {[m.for ? `For ${m.for}` : null, m.since ? `Since ${m.since}` : null]
                        .filter(Boolean)
                        .join(" · ")}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="small">Not recorded</p>
            )}
            </>
          )}

          {!profile.noneFlags?.conditions && (
            <>
            <h2>Health conditions</h2>
            {rows(profile.conditions, profile.noneFlags?.conditions) ? (
              <div className="rows">
                {rows(profile.conditions).map((c, i) => (
                  <div className="row" key={i}>
                    <strong style={{ fontSize: 19 }}>{c.what}</strong>
                    {c.year && <div className="small">Since {c.year}</div>}
                  </div>
                ))}
              </div>
            ) : (
              <p className="small">Not recorded</p>
            )}
            </>
          )}

          {!profile.noneFlags?.stays && (
            <>
            <h2>Operations and hospital stays</h2>
            {rows(profile.stays, profile.noneFlags?.stays) ? (
              <div className="rows">
                {rows(profile.stays).map((s, i) => (
                  <div className="row stay-row" key={i}>
                    <strong className="mono">{s.year}</strong>
                    <div>
                      <strong style={{ fontSize: 19 }}>{s.what}</strong>
                      {s.where && <div className="small">{s.where}</div>}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="small">Not recorded</p>
            )}
            </>
          )}

          {!profile.noneFlags?.implants && (
            <>
              <h2>Implants and devices</h2>
              {profile.implants ? (
                <p>{profile.implants}</p>
              ) : (
                <p className="small">Not recorded</p>
              )}
            </>
          )}

          <h2>If something happens, call</h2>
          {profile.emergencyName || profile.emergencyPhone ? (
            <div className="rows">
              <div className="row pair-row">
                <strong style={{ fontSize: 19 }}>{profile.emergencyName}</strong>
                {profile.emergencyPhone && <span className="mono">{profile.emergencyPhone}</span>}
              </div>
            </div>
          ) : (
            <p className="small">Not recorded</p>
          )}

          <h2>More about me</h2>
          <div className="rows">
            <div className="row pair-row">
              <span className="pair-label">My clinics</span>
              <span>{profile.clinics || "Not recorded"}</span>
            </div>
            <div className="row pair-row">
              <span className="pair-label">Family history</span>
              <span>{profile.familyHistory || "Not recorded"}</span>
            </div>
            <div className="row pair-row">
              <span className="pair-label">Blood type</span>
              <span className="mono">{profile.bloodType || "Not recorded"}</span>
            </div>
          </div>

          {noneList(profile).length > 0 && (
            <p className="small" style={{ marginTop: 24 }}>
              <strong>None:</strong> {noneList(profile).join(", ")}
            </p>
          )}
          <p className="footer-note">
            &quot;Not recorded&quot; means it hasn&apos;t been filled in yet. This app
            keeps your reports in one place. It doesn&apos;t give medical advice.
          </p>
        </>
      ) : (
        <>
          <div className="box">
            <p>
              Write down your allergies, medicines and health conditions once.
              The Show doctor screen shows them to your doctor.
            </p>
            {years && (
              <p className="small" style={{ marginTop: 8 }}>
                Your saved reports ({years}) are already in My tests and My
                reports.
              </p>
            )}
          </div>
          <div style={{ marginTop: 16 }}>
            <Link className="primary-button" href="/id/edit">
              Fill in my ID
            </Link>
          </div>
          <p className="footer-note">
            This app keeps your reports in one place. It doesn&apos;t give medical
            advice.
          </p>
        </>
      )}

      <LogOut />
      <TabBar active="id" />
    </div>
  );
}
