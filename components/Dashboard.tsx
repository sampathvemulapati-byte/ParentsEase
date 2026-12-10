"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/client";
import type { AuditSummary, Role } from "@/lib/types";
import { SEV_LABEL } from "@/lib/domain";
import { canOT } from "@/lib/roles";
import MyVisits from "./MyVisits";

const STATUS = { draft: "In progress", review: "Waiting for OT", approved: "Signed off" } as const;

export default function Dashboard({ role, setup }: { role: Role; setup: { ai: boolean; storage: boolean } }) {
  const router = useRouter();
  const [list, setList] = useState<AuditSummary[] | null>(null);
  const [err, setErr] = useState("");
  const [form, setForm] = useState({ elderName: "", area: "", auditor: "" });
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState<"all" | "draft" | "review" | "approved">(canOT(role) ? "review" : "all");

  useEffect(() => {
    try { const s = localStorage.getItem("pe_auditor"); if (s) setForm((f) => ({ ...f, auditor: s })); } catch {}
    api<{ audits: AuditSummary[] }>("/api/audits").then((d) => setList(d.audits)).catch((e) => setErr(e.message));
  }, []);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      try { localStorage.setItem("pe_auditor", form.auditor); } catch {}
      const { id } = await api<{ id: string }>("/api/audits", { method: "POST", body: JSON.stringify(form) });
      router.push(`/audit/${id}`);
    } catch (e: any) {
      setErr(e.message);
      setBusy(false);
    }
  }

  const shown = (list || []).filter((a) => filter === "all" || a.status === filter);
  const count = (s: string) => (list || []).filter((a) => a.status === s).length;

  return (
    <main className="wrap stack" style={{ paddingBlock: 28 }}>
      {(!setup.ai || !setup.storage) && (
        <div className="card" style={{ borderColor: "var(--med)" }}>
          <b>Setup is not finished.</b>{" "}
          <span className="muted">
            {!setup.storage && "Storage is not connected, so files are kept on this server only and will be lost. "}
            {!setup.ai && "No Anthropic API key is set, so the analysis runs in demo mode. "}
            See the setup guide.
          </span>
        </div>
      )}

      {role === "field" && <MyVisits />}

      <section className="panel stack">
        <h1>{canOT(role) ? "Audits to review" : "Start a home visit"}</h1>
        <form onSubmit={create} className="grid3" style={{ alignItems: "end" }}>
          <label className="f">Parent's name<input id="new-elder" type="text" value={form.elderName} onChange={(e) => setForm({ ...form, elderName: e.target.value })} placeholder="e.g. Lakshmi Rao" required /></label>
          <label className="f">Area<input id="new-area" type="text" value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })} placeholder="e.g. Jayanagar" /></label>
          <label className="f">Your name<input id="new-auditor" type="text" value={form.auditor} onChange={(e) => setForm({ ...form, auditor: e.target.value })} required /></label>
          <button className="btn primary big" disabled={busy}>{busy ? "Creating…" : "New home audit"}</button>
        </form>
      </section>

      <div className="row">
        {(["all", "draft", "review", "approved"] as const).map((f) => (
          <button key={f} className="btn" style={filter === f ? { borderColor: "var(--brand)", background: "var(--brand-soft)" } : {}} onClick={() => setFilter(f)}>
            {f === "all" ? `All (${list?.length ?? 0})` : `${STATUS[f]} (${count(f)})`}
          </button>
        ))}
      </div>

      {err && <p style={{ color: "var(--high)" }}>{err}</p>}
      {!list && !err && <p className="muted">Loading audits…</p>}
      {list && shown.length === 0 && <p className="muted">No audits here yet.</p>}

      <div className="stack" style={{ gap: 10 }}>
        {shown.map((a) => (
          <div key={a.id} className="card row" style={{ gap: 16 }}>
            <div className="grow" style={{ minWidth: 200 }}>
              <h3>{a.elderName}</h3>
              <div className="muted small">{[a.area, new Date(a.visitDate + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })].filter(Boolean).join(" · ")}</div>
            </div>
            <span className={"pill st-" + a.status}>{STATUS[a.status]}</span>
            {a.overall && <span className={"pill sev-" + a.overall}>{SEV_LABEL[a.overall]} risk</span>}
            <span className="muted small nowrap">{a.findings} hazards</span>
            <div className="row" style={{ gap: 8 }}>
              {a.status !== "approved" && <Link className="btn" href={`/audit/${a.id}`}>{role === "field" ? "Continue" : "Open"}</Link>}
              {canOT(role) && <Link className="btn primary" href={`/audit/${a.id}/review`}>{a.status === "approved" ? "Signed report" : "Review"}</Link>}
              {role === "field" && a.status === "approved" && <Link className="btn" href={`/report/${a.id}`}>Report</Link>}
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
