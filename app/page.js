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
        <Link href="/id/edit" className="small" style={{ fontWeight: 700 }}>
          Edit
        </Link>
      </div>

      {profile ? (
        <>
          <div className="box" style={{ textAlign: "center" }}>
            <h1 style={{ fontSize: 24 }}>{profile.name ? tidyCase(profile.name) : "My ID"}</h1>
            <p style={{ marginTop: 4 }}>
              {[age(profile.dob), profile.sex].filter(Boolean).join(", ") || "Not recorded"}
            </p>
          </div>

          <div style={{ marginTop: 16 }}>
            <Link className="primary-button" href="/show-doctor">
              Show this to a doctor
            </Link>
          </div>

          {noneList(profile).length > 0 && (
            <p className="small" style={{ marginTop: 16 }}>
              <strong>None:</strong> {noneList(profile).join(", ")}
            </p>
          )}

          {!profile.noneFlags?.allergies && (
            <>
            <h2>Allergic to</h2>
            {rows(profile.allergies, profile.noneFlags?.allergies) ? (
              <div className="strong-box">
                {rows(profile.allergies).map((a, i) => (
                  <div key={i} style={i > 0 ? { marginTop: 10 } : null}>
                    <strong style={{ fontSize: 19 }}>{a.what}</strong>
                    {a.reaction && (
                      <p style={{ marginTop: 2 }}>What happens: {a.reaction}</p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="small">Not recorded</p>
            )}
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
                  <div className="row" key={i}>
                    <strong className="mono" style={{ fontSize: 19 }}>{s.year}</strong>
                    <div>{s.what}</div>
                    {s.where && <div className="small">{s.where}</div>}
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
            <p>
              {profile.emergencyName}
              {profile.emergencyPhone && (
                <>
                  <br />
                  <span className="mono" style={{ fontSize: 19 }}>{profile.emergencyPhone}</span>
                </>
              )}
            </p>
          ) : (
            <p className="small">Not recorded</p>
          )}

          <h2>More about me</h2>
          <div className="rows">
            <div className="row">
              <span className="small">My clinics</span>
              <div>{profile.clinics || "Not recorded"}</div>
            </div>
            <div className="row">
              <span className="small">Family history</span>
              <div>{profile.familyHistory || "Not recorded"}</div>
            </div>
            <div className="row">
              <span className="small">Blood type</span>
              <div className="mono">{profile.bloodType || "Not recorded"}</div>
            </div>
          </div>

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
