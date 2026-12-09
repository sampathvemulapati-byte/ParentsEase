"use client";
import { useState } from "react";
import Mark from "@/components/Mark";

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
    <main style={{ minHeight: "100svh", display: "grid", placeItems: "center", padding: 16, background: "var(--brand)" }}>
      <form onSubmit={go} className="stack" style={{ width: "min(420px,100%)", background: "var(--bg)", borderRadius: 24, padding: "clamp(24px,5vw,40px)" }}>
        <div className="row"><Mark size={40} /><div><b style={{ fontSize: 20 }}>ParentsEase</b><div className="muted small">Home Safety Audit</div></div></div>
        <h1 style={{ fontSize: 30 }}>Sign in to start a home visit</h1>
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
