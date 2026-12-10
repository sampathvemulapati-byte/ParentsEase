"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import type { TeamMember } from "@/lib/types";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const ROLE = { field: "Field assistant", ot: "OT", sales: "Sales" } as const;
const fresh = (): TeamMember => ({ id: "", name: "", phone: "", role: "field", areas: "", days: [1, 2, 3, 4, 5, 6], start: "09:00", end: "18:00", active: true });

export default function TeamEditor() {
  const [team, setTeam] = useState<TeamMember[] | null>(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  useEffect(() => { api<{ team: TeamMember[] }>("/api/team").then((d) => setTeam(d.team.length ? d.team : [fresh()])).catch((e) => setMsg(e.message)); }, []);
  if (!team) return <main className="wrap" style={{ paddingBlock: 32 }}><p className="muted">{msg || "Loading…"}</p></main>;

  const upd = (i: number, patch: Partial<TeamMember>) => { setTeam(team.map((m, j) => (j === i ? { ...m, ...patch } : m))); setDirty(true); };
  async function save() {
    setBusy(true);
    try { const d = await api<{ team: TeamMember[] }>("/api/team", { method: "PUT", body: JSON.stringify({ team }) }); setTeam(d.team); setMsg("Team saved."); setDirty(false); }
    catch (e: any) { setMsg(e.message); }
    setBusy(false);
  }

  return (
    <main className="wrap stack" style={{ paddingBlock: 28, paddingBottom: 120 }}>
      <div><div className="eyebrow-q dark">Admin</div><h1>Team</h1></div>
      <p className="muted">Add the students and field assistants who do audits, the areas they can reach easily, and when they work. The schedule uses this to suggest who should go. Everyone in the field team signs in with the field passcode and picks their name.</p>
      <div className="stack">
        {team.map((m, i) => (
          <section key={m.id || "n" + i} className={"panel stack member" + (m.active ? "" : " off")}>
            <div className="grid3">
              <label className="f">Name<input type="text" value={m.name} onChange={(e) => upd(i, { name: e.target.value })} placeholder="e.g. Kavya R" /></label>
              <label className="f">Phone (WhatsApp)<input type="tel" value={m.phone} onChange={(e) => upd(i, { phone: e.target.value })} /></label>
              <label className="f">Role<select value={m.role} onChange={(e) => upd(i, { role: e.target.value as TeamMember["role"] })}>{Object.entries(ROLE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
            </div>
            {m.role === "field" && (
              <>
                <label className="f">Areas they cover, separated by commas<input type="text" value={m.areas} onChange={(e) => upd(i, { areas: e.target.value })} placeholder="e.g. Jayanagar, JP Nagar, Basavanagudi, BTM Layout" /></label>
                <div className="row" style={{ alignItems: "end" }}>
                  <div className="f grow"><span>Working days</span>
                    <div className="seg sm">{DAYS.map((d, k) => <button key={d} type="button" aria-pressed={m.days.includes(k)} onClick={() => upd(i, { days: m.days.includes(k) ? m.days.filter((x) => x !== k) : [...m.days, k].sort() })}>{d}</button>)}</div>
                  </div>
                  <label className="f" style={{ width: 130 }}>From<input type="time" step={1800} value={m.start} onChange={(e) => upd(i, { start: e.target.value })} /></label>
                  <label className="f" style={{ width: 130 }}>To<input type="time" step={1800} value={m.end} onChange={(e) => upd(i, { end: e.target.value })} /></label>
                </div>
              </>
            )}
            <div className="row">
              <label className="check"><input type="checkbox" checked={m.active} onChange={(e) => upd(i, { active: e.target.checked })} /> Active</label>
              <span className="grow" />
              <button className="btn quiet small" style={{ color: "var(--high)" }} onClick={() => { setTeam(team.filter((_, j) => j !== i)); setDirty(true); }}>Remove</button>
            </div>
          </section>
        ))}
      </div>
      <div><button className="btn" onClick={() => { setTeam([...team, fresh()]); setDirty(true); }}>+ Add a person</button></div>
      <div className="actionbar"><div className="wrap row">
        <span className="muted small grow">{msg || (dirty ? "You have unsaved changes." : `${team.filter((m) => m.active && m.role === "field").length} active field assistants`)}</span>
        <button className="btn primary big" onClick={save} disabled={busy}>{busy ? "Saving…" : "Save team"}</button>
      </div></div>
    </main>
  );
}
