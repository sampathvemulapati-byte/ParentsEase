"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client";
import type { Booking, BookingStatus, TeamMember } from "@/lib/types";
import { STATUS_LABEL, addDays, dateLabel, timeLabel, todayIST } from "@/lib/schedule";

type B = Booking & { status: BookingStatus };

export default function MyVisits() {
  const router = useRouter();
  const [team, setTeam] = useState<TeamMember[] | null>(null);
  const [list, setList] = useState<B[]>([]);
  const [me, setMe] = useState("");
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");

  async function load() {
    try {
      const [t, b] = await Promise.all([api<{ team: TeamMember[] }>("/api/team"), api<{ bookings: B[] }>("/api/bookings")]);
      setTeam(t.team.filter((m) => m.role === "field" && m.active));
      setList(b.bookings);
    } catch (e: any) { setErr(e.message); }
  }
  useEffect(() => { try { setMe(localStorage.getItem("pe_member") || ""); } catch {} load(); }, []);

  if (!team || team.length === 0) return null; // no team set up yet: the plain "start a visit" form is enough
  const meM = team.find((m) => m.id === me);
  const today = todayIST();
  const until = addDays(today, 7);
  const mine = list.filter((b) => b.assigneeId === me && b.date >= addDays(today, -1) && b.date <= until && ["assigned", "in_progress", "no_show"].includes(b.status));

  async function start(b: B) {
    setBusy(b.id);
    try {
      const { auditId } = await api<{ auditId: string }>(`/api/bookings/${b.id}/start`, { method: "POST" });
      router.push(`/audit/${auditId}`);
    } catch (e: any) { setErr(e.message); setBusy(""); }
  }
  async function notHome(b: B) {
    setBusy(b.id);
    try { await api(`/api/bookings/${b.id}`, { method: "PUT", body: JSON.stringify({ noShow: b.status !== "no_show" }) }); await load(); } catch (e: any) { setErr(e.message); }
    setBusy("");
  }

  return (
    <section className="panel stack">
      <div className="row">
        <h1 className="grow">{meM ? `${meM.name.split(" ")[0]}'s visits` : "My visits"}</h1>
        <label className="f inline">I am
          <select id="me" value={me} onChange={(e) => { setMe(e.target.value); try { localStorage.setItem("pe_member", e.target.value); } catch {} }}>
            <option value="">Choose your name</option>
            {team.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        </label>
      </div>
      {err && <p style={{ color: "var(--high)" }}>{err}</p>}
      {!me ? <p className="muted">Choose your name to see the visits planned for you.</p> : mine.length === 0 ? <p className="muted">No visits planned for you in the next 7 days.</p> : (
        <div className="stack" style={{ gap: 10 }}>
          {mine.map((b) => (
            <article key={b.id} className={"myvisit" + (b.date === today ? " today" : "")}>
              <div className="when"><b>{b.date === today ? "Today" : b.date === addDays(today, 1) ? "Tomorrow" : dateLabel(b.date)}</b><span>{timeLabel(b.time)}</span></div>
              <div className="grow stack" style={{ gap: 4 }}>
                <h3>{b.elderName}{b.elderAge ? `, ${b.elderAge}` : ""}</h3>
                <p className="small">{b.address}{b.area ? `, ${b.area}` : ""}</p>
                {b.notes && <p className="small muted">Note: {b.notes}</p>}
                <div className="row small" style={{ gap: 14 }}>
                  {b.mapLink && <a href={b.mapLink} target="_blank" rel="noreferrer">Open map</a>}
                  {b.familyPhone && <a href={`tel:${b.familyPhone}`}>Call {b.familyName || "family"}</a>}
                  <span className={"vs s-" + b.status}>{STATUS_LABEL[b.status]}</span>
                </div>
              </div>
              <div className="stack" style={{ gap: 8 }}>
                <button className="btn primary big" onClick={() => start(b)} disabled={!!busy}>{busy === b.id ? "Opening…" : b.auditId ? "Continue visit" : "Start visit"}</button>
                {!b.auditId && <button className="btn quiet small" onClick={() => notHome(b)} disabled={!!busy}>{b.status === "no_show" ? "They are home now" : "Family not home"}</button>}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
