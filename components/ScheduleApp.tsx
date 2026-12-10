"use client";
import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/client";
import type { Booking, BookingStatus, Role, TeamMember } from "@/lib/types";
import {
  STATUS_LABEL, addDays, dateLabel, dayGrid, mondayOf, msgToAssistant, msgToFamily, suggest, timeLabel, todayIST, waLink,
} from "@/lib/schedule";

type B = Booking & { status: BookingStatus };

const PACKAGES = ["Home safety audit", "Audit + Bathroom Essential", "Audit + Bathroom Plus", "Audit + Bathroom Complete", "Audit + Home + Bathroom Complete", "Post-hospital home check"];
const SOURCES = ["Instagram", "Facebook", "WhatsApp", "RWA or society", "Referral", "Doctor or hospital", "Website", "Event", "Other"];

const blank = (date: string): Partial<Booking> => ({
  elderName: "", elderAge: null, familyName: "", familyPhone: "", relation: "", address: "", area: "", mapLink: "",
  date, time: "10:00", duration: 120, assigneeId: "", pkg: "Home safety audit", price: null, payment: "pending", source: "", notes: "",
});

export default function ScheduleApp({ role }: { role: Role }) {
  const [list, setList] = useState<B[] | null>(null);
  const [team, setTeam] = useState<TeamMember[]>([]);
  const [err, setErr] = useState("");
  const [week, setWeek] = useState(() => mondayOf(todayIST()));
  const [who, setWho] = useState("all");
  const [edit, setEdit] = useState<Partial<Booking> | null>(null);

  async function load() {
    try {
      const [b, t] = await Promise.all([api<{ bookings: B[] }>("/api/bookings"), api<{ team: TeamMember[] }>("/api/team")]);
      setList(b.bookings);
      setTeam(t.team);
    } catch (e: any) { setErr(e.message); }
  }
  useEffect(() => { load(); }, []);

  const name = (id: string) => team.find((m) => m.id === id)?.name;
  const days = Array.from({ length: 7 }, (_, i) => addDays(week, i));
  const today = todayIST();
  const shown = (list || []).filter((b) => who === "all" || (who === "none" ? !b.assigneeId : b.assigneeId === who));
  const upcoming = (list || []).filter((b) => b.date >= today && b.status !== "cancelled");
  const unassigned = upcoming.filter((b) => b.status === "booked");
  const todays = (list || []).filter((b) => b.date === today && b.status !== "cancelled");
  const unpaid = upcoming.filter((b) => b.payment === "pending");
  const withOT = (list || []).filter((b) => b.status === "with_ot");
  const field = team.filter((m) => m.role === "field" && m.active);

  return (
    <main className="wrap stack" style={{ paddingBlock: 28 }}>
      <div className="row">
        <div className="grow"><div className="eyebrow-q dark">Planning</div><h1>Audit schedule</h1></div>
        <button className="btn primary big" onClick={() => setEdit(blank(today < week ? week : today))}>+ Book an audit</button>
      </div>
      {err && <p style={{ color: "var(--high)" }}>{err}</p>}
      {team.length > 0 && field.length === 0 && <div className="guide warn"><b>No field team yet.</b> {role === "admin" ? <>Add your students and field assistants in <a href="/console/team">Team</a> so the app can plan visits.</> : "Ask the admin to add the field team."}</div>}
      {team.length === 0 && list && <div className="guide warn"><b>Start by adding your team.</b> {role === "admin" ? <>Go to <a href="/console/team">Team</a> and add the students and field assistants, the areas they cover and the days they work.</> : "Ask the admin to add the field team."}</div>}

      <div className="kpis">
        <button className="kpi" data-tone={unassigned.length ? "warn" : undefined} onClick={() => setWho("none")}><b>{unassigned.length}</b><span>need a person</span></button>
        <div className="kpi"><b>{todays.length}</b><span>visits today</span></div>
        <div className="kpi"><b>{upcoming.length}</b><span>upcoming</span></div>
        <div className="kpi" data-tone={withOT.length ? "info" : undefined}><b>{withOT.length}</b><span>waiting for OT</span></div>
        <div className="kpi" data-tone={unpaid.length ? "warn" : undefined}><b>{unpaid.length}</b><span>payment pending</span></div>
      </div>

      <div className="row">
        <div className="seg sm" role="group" aria-label="Week">
          <button type="button" onClick={() => setWeek(addDays(week, -7))} aria-label="Previous week">‹</button>
          <button type="button" aria-pressed={week === mondayOf(today)} onClick={() => setWeek(mondayOf(today))}>This week</button>
          <button type="button" onClick={() => setWeek(addDays(week, 7))} aria-label="Next week">›</button>
        </div>
        <b className="grow">{dateLabel(days[0], { day: "numeric", month: "short" })} – {dateLabel(days[6], { day: "numeric", month: "short", year: "numeric" })}</b>
        <label className="f inline">Show
          <select value={who} onChange={(e) => setWho(e.target.value)}>
            <option value="all">Everyone</option>
            <option value="none">Needs a person</option>
            {field.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        </label>
      </div>

      {!list ? <p className="muted">Loading the schedule…</p> : (
        <div className="week">
          {days.map((d) => {
            const items = shown.filter((b) => b.date === d);
            return (
              <section key={d} className={"day" + (d === today ? " today" : "")} aria-label={dateLabel(d, { weekday: "long", day: "numeric", month: "long" })}>
                <header><span>{dateLabel(d, { weekday: "short" })}</span><b>{dateLabel(d, { day: "numeric" })}</b>{items.length > 0 && <i>{items.length}</i>}</header>
                <div className="day-list">
                  {items.map((b) => (
                    <button key={b.id} className="visit" data-status={b.status} onClick={() => setEdit(b)}>
                      <span className="t">{timeLabel(b.time)}</span>
                      <b>{b.elderName}</b>
                      <span className="small muted">{b.area || "No area"}</span>
                      <span className={"who" + (b.assigneeId ? "" : " none")}>{name(b.assigneeId) || "Needs a person"}</span>
                      {b.status !== "booked" && <span className={"vs s-" + b.status}>{STATUS_LABEL[b.status]}</span>}
                    </button>
                  ))}
                  {role !== "field" && <button className="addday" onClick={() => setEdit(blank(d))} aria-label={`Book on ${dateLabel(d)}`}>+</button>}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {edit && <BookingSheet initial={edit} team={team} all={list || []} role={role} close={() => setEdit(null)} saved={() => { setEdit(null); load(); }} />}
    </main>
  );
}

function BookingSheet({ initial, team, all, role, close, saved }: { initial: Partial<Booking>; team: TeamMember[]; all: B[]; role: Role; close: () => void; saved: () => void }) {
  const [b, setB] = useState<Partial<Booking>>(initial);
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState("");
  const [me, setMe] = useState("");
  const isNew = !initial.id;
  const status = (initial as B).status as BookingStatus | undefined;
  useEffect(() => { try { setMe(localStorage.getItem("pe_me") || ""); } catch {} }, []);
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && close();
    addEventListener("keydown", k);
    document.body.style.overflow = "hidden";
    return () => { removeEventListener("keydown", k); document.body.style.overflow = ""; };
  }, [close]);

  const set = (patch: Partial<Booking>) => setB((x) => ({ ...x, ...patch }));
  const full = { id: b.id || "new", date: b.date || "", time: b.time || "10:00", duration: Number(b.duration) || 120, area: b.area || "" };
  const sugg = useMemo(() => (full.date ? suggest(team, all, full) : []), [team, all, full.date, full.time, full.duration, full.area]);
  const grid = useMemo(() => (full.date ? dayGrid(team, all, full.date, full.duration, b.id) : []), [team, all, full.date, full.duration, b.id]);
  const assignee = team.find((m) => m.id === b.assigneeId);
  const chosen = sugg.find((x) => x.member.id === b.assigneeId);
  const appUrl = typeof location !== "undefined" ? location.origin : "";

  async function save(extra?: Partial<Booking>) {
    setBusy("Saving…"); setMsg("");
    try {
      try { if (me) localStorage.setItem("pe_me", me); } catch {}
      const body = { ...b, ...extra, createdBy: b.createdBy || me };
      if (isNew) await api("/api/bookings", { method: "POST", body: JSON.stringify(body) });
      else await api(`/api/bookings/${b.id}`, { method: "PUT", body: JSON.stringify(body) });
      saved();
    } catch (e: any) { setMsg(e.message); setBusy(""); }
  }
  async function del() {
    if (!confirm("Delete this booking for good?")) return;
    setBusy("Deleting…");
    try { await api(`/api/bookings/${b.id}`, { method: "DELETE" }); saved(); } catch (e: any) { setMsg(e.message); setBusy(""); }
  }

  const t = (k: keyof Booking) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => set({ [k]: e.target.value } as any);
  const ready = (b.elderName || "").trim() && b.date && b.time;

  return (
    <div className="sheet-bg" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title">
        <div className="sheet-head">
          <div className="grow">
            <h2 id="sheet-title">{isNew ? "Book a home audit" : b.elderName}</h2>
            {status && <span className={"vs s-" + status}>{STATUS_LABEL[status]}</span>}
          </div>
          <button className="btn quiet" onClick={close} aria-label="Close">✕</button>
        </div>

        <div className="sheet-body stack lg">
          <fieldset className="stack">
            <legend>Who is it for</legend>
            <div className="grid3">
              <label className="f">Parent's name<input id="bk-elder" type="text" value={b.elderName || ""} onChange={t("elderName")} required /></label>
              <label className="f">Age<input type="number" inputMode="numeric" value={b.elderAge ?? ""} onChange={(e) => set({ elderAge: e.target.value ? Number(e.target.value) : null })} /></label>
              <label className="f">Family contact<input type="text" value={b.familyName || ""} onChange={t("familyName")} placeholder="e.g. Priya (daughter)" /></label>
              <label className="f">Phone (WhatsApp)<input type="tel" inputMode="tel" value={b.familyPhone || ""} onChange={t("familyPhone")} /></label>
              <label className="f">Relation<input type="text" value={b.relation || ""} onChange={t("relation")} placeholder="e.g. son in Pune" /></label>
            </div>
          </fieldset>

          <fieldset className="stack">
            <legend>Where</legend>
            <label className="f">Address<textarea rows={2} value={b.address || ""} onChange={t("address")} placeholder="Flat, building, street, landmark" /></label>
            <div className="grid2">
              <label className="f">Area<input id="bk-area" type="text" value={b.area || ""} onChange={t("area")} placeholder="e.g. Jayanagar" list="areas" /></label>
              <label className="f">Google Maps link<input type="url" value={b.mapLink || ""} onChange={t("mapLink")} placeholder="Paste the pin the family shares" /></label>
            </div>
            <datalist id="areas">{Array.from(new Set([...all.map((x) => x.area), ...team.flatMap((m) => m.areas.split(",").map((s) => s.trim()))].filter(Boolean))).map((a) => <option key={a} value={a} />)}</datalist>
          </fieldset>

          <fieldset className="stack">
            <legend>When, and who goes</legend>
            <div className="grid3">
              <label className="f">Date<input id="bk-date" type="date" value={b.date || ""} onChange={t("date")} /></label>
              <label className="f">Time<input id="bk-time" type="time" step={900} value={b.time || ""} onChange={t("time")} /></label>
              <label className="f">Length
                <select value={b.duration || 120} onChange={(e) => set({ duration: Number(e.target.value) })}>
                  {[60, 90, 120, 150, 180, 240].map((m) => <option key={m} value={m}>{m / 60} hours</option>)}
                </select>
              </label>
            </div>

            {grid.length > 0 && (
              <div className="avail" role="grid" aria-label="Who is free that day" style={{ ["--n" as any]: grid[0].cells.length }}>
                <div className="avail-row head"><span />{grid[0].cells.map((c) => <span key={c.time}>{timeLabel(c.time).replace(" ", "")}</span>)}</div>
                {grid.map((r) => (
                  <div key={r.member.id} className="avail-row">
                    <span className="nm" title={r.member.areas}>{r.member.name}</span>
                    {r.cells.map((c) => (
                      <button key={c.time} type="button" className={"cell " + c.state + (b.assigneeId === r.member.id && b.time === c.time ? " pick" : "")}
                        disabled={c.state !== "free"} title={c.state === "visit" ? `${c.booking?.elderName}, ${c.booking?.area}` : c.state === "travel" ? "Too close to another visit" : c.state === "off" ? "Not working" : `Book ${r.member.name} at ${timeLabel(c.time)}`}
                        onClick={() => set({ assigneeId: r.member.id, time: c.time })} />
                    ))}
                  </div>
                ))}
                <div className="avail-key small muted"><i className="cell free" /> free, tap to book <i className="cell visit" /> visit <i className="cell travel" /> travel gap <i className="cell off" /> not working</div>
              </div>
            )}

            {sugg.length > 0 && (
              <div className="stack" style={{ gap: 8 }}>
                <b>Suggested for {timeLabel(full.time)}{full.area ? ` in ${full.area}` : ""}</b>
                {sugg.slice(0, 4).map((s, i) => (
                  <div key={s.member.id} className={"sugg" + (s.ok ? "" : " no") + (b.assigneeId === s.member.id ? " on" : "")}>
                    <div className="grow"><b>{i === 0 && s.ok ? "★ " : ""}{s.member.name}</b><div className="small muted">{s.reasons.join(" · ")}</div></div>
                    {b.assigneeId === s.member.id ? <span className="pill lv-help">Assigned</span> : <button type="button" className={"btn" + (s.ok && i === 0 ? " primary" : "")} onClick={() => set({ assigneeId: s.member.id })}>{s.ok ? "Assign" : "Assign anyway"}</button>}
                  </div>
                ))}
                {b.assigneeId && <button type="button" className="btn quiet small" style={{ justifySelf: "start" }} onClick={() => set({ assigneeId: "" })}>Leave unassigned for now</button>}
              </div>
            )}
            {b.assigneeId && chosen && !chosen.ok && <p className="small" style={{ color: "var(--med)" }}>Heads up: {chosen.reasons.filter((r) => !r.startsWith("Covers") && !r.startsWith("Already")).join(", ")}.</p>}
          </fieldset>

          <fieldset className="stack">
            <legend>What was sold</legend>
            <div className="grid3">
              <label className="f">Package<input type="text" list="pkgs" value={b.pkg || ""} onChange={t("pkg")} /></label>
              <label className="f">Amount (₹)<input type="number" min={0} value={b.price ?? ""} onChange={(e) => set({ price: e.target.value === "" ? null : Number(e.target.value) })} /></label>
              <div className="f"><span>Payment</span>
                <div className="seg sm">{(["paid", "pending", "free"] as const).map((p) => <button key={p} type="button" aria-pressed={b.payment === p} onClick={() => set({ payment: p })}>{p === "paid" ? "Paid" : p === "pending" ? "Pending" : "Free"}</button>)}</div>
              </div>
              <label className="f">Where did they hear of us<select value={b.source || ""} onChange={t("source")}><option value="">Choose</option>{SOURCES.map((s) => <option key={s}>{s}</option>)}</select></label>
              <label className="f">Booked by<input type="text" value={b.createdBy || me} onChange={(e) => (b.id ? set({ createdBy: e.target.value }) : setMe(e.target.value))} placeholder="Your name" /></label>
            </div>
            <datalist id="pkgs">{PACKAGES.map((p) => <option key={p} value={p} />)}</datalist>
            <label className="f">Notes for the visit<textarea rows={2} value={b.notes || ""} onChange={t("notes")} placeholder="e.g. Father uses a walker; call the son before going; dog at home" /></label>
          </fieldset>

          {!isNew && (
            <div className="stack" style={{ gap: 10 }}>
              <b>Send the details on WhatsApp</b>
              <div className="row">
                {assignee?.phone ? <a className="btn" target="_blank" rel="noreferrer" href={waLink(assignee.phone, msgToAssistant(b as Booking, assignee, appUrl))}>To {assignee.name}</a> : <span className="muted small">Assign someone with a phone number to message them.</span>}
                {b.familyPhone && <a className="btn" target="_blank" rel="noreferrer" href={waLink(b.familyPhone, msgToFamily(b as Booking, assignee))}>To the family</a>}
              </div>
              <span className="small muted">Save your changes first, then send. WhatsApp opens with the message ready.</span>
            </div>
          )}
          {msg && <p style={{ color: "var(--high)" }}>{msg}</p>}
        </div>

        <div className="sheet-foot row">
          {!isNew && (
            <>
              {b.auditId && <a className="btn" href={`/audit/${b.auditId}${role === "admin" ? "/review" : ""}`}>Open audit</a>}
              {!b.cancelled ? <button className="btn danger" onClick={() => save({ cancelled: true })} disabled={!!busy}>Cancel visit</button> : <button className="btn" onClick={() => save({ cancelled: false })} disabled={!!busy}>Restore</button>}
              {role === "admin" && <button className="btn quiet" style={{ color: "var(--high)" }} onClick={del} disabled={!!busy}>Delete</button>}
            </>
          )}
          <span className="grow" />
          <button className="btn" onClick={close}>Close</button>
          <button className="btn primary big" onClick={() => save()} disabled={!ready || !!busy}>{busy || (isNew ? "Book visit" : "Save")}</button>
        </div>
      </div>
    </div>
  );
}
