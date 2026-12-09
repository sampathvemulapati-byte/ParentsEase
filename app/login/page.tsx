"use client";
import { useState } from "react";
import Wordmark from "@/components/Wordmark";

export default function Login() {
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  async function go(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    const res = await fetch("/api/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ passcode: code }) });
    const d = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setErr(d.error || "Could not sign in.");
    location.href = "/";
  }
  return (
    <main className="login">
      <div className="login-brand">
        <Wordmark size={30} tone="light" />
        <p>Where care becomes presence, not distance.</p>
      </div>
      <form onSubmit={go} className="stack login-card">
        <h1 style={{ fontSize: 26 }}>Sign in to start a home visit</h1>
        <label className="f">
          Team passcode
          <input id="passcode" type="password" autoComplete="current-password" value={code} onChange={(e) => setCode(e.target.value)} autoFocus />
        </label>
        {err && <p style={{ color: "var(--high)", fontWeight: 600 }}>{err}</p>}
        <button className="btn primary big" disabled={busy || !code}>{busy ? "Checking…" : "Sign in"}</button>
        <p className="muted small">Field experts and OTs have separate passcodes. Ask the ParentsEase founder if you don't have yours.</p>
      </form>
    </main>
  );
}
