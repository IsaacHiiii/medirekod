"use client";

import { useState } from "react";
import { browserDb } from "@/lib/supabase-browser";

const input = {
  width: "100%",
  fontSize: 20,
  minHeight: 52,
  padding: "0 12px",
  border: "1px solid var(--border)",
  borderRadius: 6,
  background: "var(--sheet)",
  color: "var(--ink)",
  fontFamily: "inherit",
};

// Log in with a 6-digit code sent by email (Supabase Auth). No passwords.
export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function sendCode(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const { error } = await browserDb().auth.signInWithOtp({ email: email.trim() });
    setBusy(false);
    if (error) return setError(`The code couldn't be sent. ${error.message}`);
    setSent(true);
  }

  async function checkCode(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const { error } = await browserDb().auth.verifyOtp({
      email: email.trim(),
      token: code.replace(/\s/g, ""),
      type: "email",
    });
    if (error) {
      setBusy(false);
      return setError("That code didn't work. Check it, or send a new code.");
    }
    window.location.href = "/"; // full load, so every page sees the login
  }

  return (
    <div className="page" style={{ paddingBottom: 40 }}>
      <h1>MediRekod</h1>
      <p style={{ marginTop: 8 }}>Your medical reports in one place.</p>

      {!sent ? (
        <form onSubmit={sendCode} style={{ marginTop: 24, display: "grid", gap: 12 }}>
          <label style={{ display: "grid", gap: 6, fontWeight: 700 }}>
            Your email
            <input
              style={input}
              type="email"
              autoComplete="email"
              inputMode="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <button className="primary-button" disabled={busy || !email.trim()}>
            {busy ? "Sending…" : "Send me a code"}
          </button>
          <p className="small">We&apos;ll email you a 6-digit code. No password needed.</p>
          <button
            type="button"
            className="small"
            style={{ background: "none", border: "none", color: "var(--blue)", textDecoration: "underline", minHeight: 44, justifySelf: "start" }}
            disabled={!email.trim()}
            onClick={() => setSent(true)}
          >
            I already have a code
          </button>
        </form>
      ) : (
        <form onSubmit={checkCode} style={{ marginTop: 24, display: "grid", gap: 12 }}>
          <p>
            We sent a code to <strong>{email.trim()}</strong>. It can take a minute. Check
            your spam folder too.
          </p>
          <label style={{ display: "grid", gap: 6, fontWeight: 700 }}>
            The code from the email
            <input
              className="mono"
              style={{ ...input, fontSize: 28, letterSpacing: 6 }}
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={10}
              required
              autoFocus
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />
          </label>
          <button className="primary-button" disabled={busy || code.replace(/\s/g, "").length < 6}>
            {busy ? "Checking…" : "Log in"}
          </button>
          <button
            type="button"
            className="secondary-button"
            disabled={busy}
            onClick={() => {
              setSent(false);
              setCode("");
              setError("");
            }}
          >
            Use a different email or send a new code
          </button>
        </form>
      )}

      {error && (
        <p role="alert" style={{ marginTop: 12, fontWeight: 700 }}>
          {error}
        </p>
      )}

      <p className="footer-note">
        This app keeps your reports in one place. It doesn&apos;t give medical advice.
      </p>
    </div>
  );
}
