"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { api, fileUrl, makeSaver } from "@/lib/client";
import { readMobility, recommend, SEV_LABEL, SEV_ORDER, inr } from "@/lib/domain";
import type { Audit, Catalog, Finding, Room, Severity } from "@/lib/types";
import Shot from "./Shot";
import { OVERLAY_IDS } from "@/lib/overlays";
import LifeReview from "./LifeReview";

export default function ReviewApp({ id }: { id: string }) {
  const [a, setA] = useState<Audit | null>(null);
  const [cat, setCat] = useState<Catalog | null>(null);
  const [err, setErr] = useState("");
  const [save, setSave] = useState<{ s: string; msg?: string }>({ s: "saved" });
  const [busy, setBusy] = useState("");
  const [copied, setCopied] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);
  const saver = useMemo(() => makeSaver((s, msg) => setSave({ s, msg })), []);

  useEffect(() => {
    Promise.all([api<{ audit: Audit }>(`/api/audits/${id}`), api<{ catalog: Catalog }>("/api/catalog")])
      .then(([x, y]) => { setA(x.audit); setCat(y.catalog); })
      .catch((e) => setErr(e.message));
  }, [id]);

  function update(fn: (d: Audit) => void, delay?: number) {
    setA((prev) => {
      if (!prev) return prev;
      const next: Audit = structuredClone(prev);
      fn(next);
      saver.queue(next, delay);
      return next;
    });
  }

  if (err) return <main className="wrap" style={{ paddingBlock: 32 }}><p style={{ color: "var(--high)" }}>{err}</p></main>;
  if (!a || !cat) return <main className="wrap" style={{ paddingBlock: 32 }}><p className="muted">Opening the audit…</p></main>;

  const approved = a.status === "approved";
  const reportUrl = typeof window !== "undefined" ? `${location.origin}/report/${a.id}?k=${a.reportKey}` : "";
  const rec = recommend(a, cat);
  const mob = readMobility(a);

  async function regenerateSummary() {
    setBusy("Writing the summary…");
    try {
      await saver.now(a!);
      const { audit } = await api<{ audit: Audit }>(`/api/audits/${a!.id}/summarize`, { method: "POST" });
      setA(audit);
    } catch (e: any) { setErr(e.message); }
    setBusy("");
  }

  async function approve() {
    setBusy("Signing off…");
    try {
      await saver.now(a!);
      const { audit } = await api<{ audit: Audit }>(`/api/audits/${a!.id}/approve`, { method: "POST", body: JSON.stringify({ review: a!.review }) });
      setA(audit);
    } catch (e: any) { alertLike(e.message); }
    setBusy("");
  }
  async function reopen() {
    setBusy("Reopening…");
    try {
      const { audit } = await api<{ audit: Audit }>(`/api/audits/${a!.id}/approve`, { method: "POST", body: JSON.stringify({ action: "reopen" }) });
      setA(audit);
    } catch (e: any) { alertLike(e.message); }
    setBusy("");
  }
  function alertLike(m: string) { setSave({ s: "error", msg: m }); }

  return (
    <main className="wrap stack" style={{ paddingBlock: 24, paddingBottom: 80 }}>
      <div className="row">
        <div className="grow">
          <h1>Review: {a.elder.name || "Unnamed"}</h1>
          <div className="muted small">{[a.elder.age && `${a.elder.age} years`, a.home.area, a.auditor && `Visit by ${a.auditor}`, a.visitDate].filter(Boolean).join(" · ")}</div>
        </div>
        <span className="saving" aria-live="polite">{save.s === "saving" ? "Saving…" : save.s === "error" ? <span style={{ color: "var(--high)" }}>{save.msg}</span> : "All changes saved"}</span>
      </div>
      <div className="row">
        <Link className="btn" href={`/report/${a.id}`}>Preview family report</Link>
        {!approved && <Link className="btn" href={`/audit/${a.id}`}>Open field audit</Link>}
      </div>

      {a.elder.conditions && <div className="card"><b>Health as told by the family:</b> {a.elder.conditions}</div>}

      <fieldset disabled={approved} style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }} className="stack">
        <section className="panel stack">
          <div className="row"><h2 className="grow">Summary for the family</h2><button className="btn" type="button" onClick={regenerateSummary} disabled={!!busy}>Rewrite from findings</button></div>
          {!a.summary && <p className="muted">No summary yet. Write one from the findings.</p>}
          {a.summary && (
            <>
              <div className="grid3">
                <label className="f">Overall fall risk
                  <select id="overall" value={a.summary.overall} onChange={(e) => update((d) => (d.summary!.overall = e.target.value as Severity), 0)}>
                    <option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option>
                  </select>
                </label>
                <label className="check" style={{ alignSelf: "end", paddingBottom: 10 }}><input type="checkbox" checked={a.summary.needsInPersonOT} onChange={(e) => update((d) => (d.summary!.needsInPersonOT = e.target.checked), 0)} /> Recommend an in-person OT visit</label>
              </div>
              <label className="f">Headline<textarea id="headline" value={a.summary.headline} onChange={(e) => update((d) => (d.summary!.headline = e.target.value))} /></label>
              <label className="f">Top actions, one per line<textarea id="actions" style={{ minHeight: 140 }} value={a.summary.topActions.join("\n")} onChange={(e) => update((d) => (d.summary!.topActions = e.target.value.split("\n")))} /></label>
              <label className="f">Free things the family can do today, one per line (keep to 2 or 3)<textarea id="free-tips" value={(a.summary.freeTips || []).join("\n")} onChange={(e) => update((d) => (d.summary!.freeTips = e.target.value.split("\n")))} /></label>
              {a.summary.needsInPersonOT && <label className="f">Why an in-person visit<input type="text" value={a.summary.inPersonReason} onChange={(e) => update((d) => (d.summary!.inPersonReason = e.target.value))} /></label>}
            </>
          )}
          {mob.length > 0 && (
            <div className="stack" style={{ gap: 6 }}>
              <b>Mobility tests</b>
              {mob.map((m) => <div key={m.label} className="row small"><span className={"pill sev-" + m.level}>{m.level === "high" ? "Risk" : m.level === "medium" ? "Check" : "OK"}</span><b>{m.label}</b><span className="muted">{m.detail}</span></div>)}
              {a.mobility.notes && <p className="small muted">Field notes: {a.mobility.notes}</p>}
            </div>
          )}
        </section>

        <LifeReview a={a} update={update} />

        {a.rooms.filter((r) => !r.skipped && (r.media.length || r.findings.length)).map((r) => (
          <RoomReview key={r.key} a={a} room={r} cat={cat} update={update} />
        ))}

        <section className="panel stack">
          <h2>Products for this home</h2>
          {rec.needed.length === 0 && <p className="muted">No products are linked to the findings yet. Tick products on each finding.</p>}
          {rec.kits.map((k) => (
            <div key={k.id} className="card row"><b className="grow">{k.name}</b><span className="nowrap">{inr(k.price)}</span></div>
          ))}
          {rec.extras.map((pid) => {
            const p = cat.products.find((x) => x.id === pid)!;
            return <div key={pid} className="card row"><span className="grow">{p.name}</span><span className="nowrap">{inr(p.price)}</span></div>;
          })}
          <p className="muted small">Kits are chosen automatically to cover the ticked products. Set prices in <Link href="/admin">Products and prices</Link>.</p>
        </section>
      </fieldset>

      <section className="panel stack" style={{ background: approved ? "var(--brand-soft)" : undefined }}>
        <h2>{approved ? "Signed off" : "Sign off"}</h2>
        <fieldset disabled={approved} style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }} className="stack">
          <div className="grid3">
            <label className="f">OT name<input id="ot-name" type="text" value={a.review.otName} onChange={(e) => update((d) => (d.review.otName = e.target.value))} /></label>
            <label className="f">Qualification<input id="ot-qual" type="text" value={a.review.otQualification} onChange={(e) => update((d) => (d.review.otQualification = e.target.value))} placeholder="e.g. MOT (Neuro)" /></label>
            <label className="f">Registration no.<input id="ot-reg" type="text" value={a.review.otRegistration} onChange={(e) => update((d) => (d.review.otRegistration = e.target.value))} placeholder="AIOTA / council number" /></label>
          </div>
          <label className="f">Note from the OT to the family<textarea id="ot-notes" value={a.review.notes} onChange={(e) => update((d) => (d.review.notes = e.target.value))} /></label>
          <label className="f">Teach the AI (optional, not shown to the family)
            <textarea id="ot-lesson" value={a.review.lessonNote || ""} onChange={(e) => update((d) => (d.review.lessonNote = e.target.value))} placeholder="One tip per line, e.g. In old Bengaluru houses, always check the step down into the bathroom." />
            <span className="small muted">When you sign off, your edits, removals and added hazards are also saved as lessons, so the AI does better on the next home.</span>
          </label>
        </fieldset>
        {!approved ? (
          <div className="row">
            <button className="btn primary big" onClick={approve} disabled={!!busy || !a.review.otName.trim() || !a.summary}>{busy || "Sign off and create family link"}</button>
            {!a.summary && <span className="muted">Write the summary first.</span>}
          </div>
        ) : (
          <div className="stack">
            <p>Signed by {a.review.otName} on {new Date(a.review.approvedAt!).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}. Share this private link with the family:</p>
            <div className="row">
              <input type="text" readOnly value={reportUrl} onFocus={(e) => e.target.select()} className="grow" style={{ maxWidth: 640 }} />
              <button className="btn primary" onClick={async () => { try { await navigator.clipboard.writeText(reportUrl); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch {} }}>{copied ? "Copied" : "Copy link"}</button>
              <a className="btn" href={reportUrl} target="_blank" rel="noreferrer">Open</a>
            </div>
            <div><button className="btn danger" onClick={reopen} disabled={!!busy}>Reopen to edit</button></div>
          </div>
        )}
      </section>

      <section className="row" style={{ justifyContent: "flex-end" }}>
        {!confirmDel ? (
          <button className="btn quiet" style={{ color: "var(--high)" }} onClick={() => setConfirmDel(true)}>Delete this audit</button>
        ) : (
          <div className="card row" style={{ borderColor: "var(--high)" }}>
            <span>Delete this audit, its photos and the family link for good?</span>
            <button className="btn danger" onClick={async () => { setBusy("Deleting…"); try { await api(`/api/audits/${a.id}`, { method: "DELETE" }); location.href = "/"; } catch (e: any) { alertLike(e.message); setBusy(""); } }} disabled={!!busy}>Yes, delete</button>
            <button className="btn" onClick={() => setConfirmDel(false)}>Cancel</button>
          </div>
        )}
      </section>
    </main>
  );
}

function FixControls({ f, cat, edit }: { f: Finding; cat: Catalog; edit: (fid: string, fn: (f: Finding) => void, delay?: number) => void }) {
  const o = f.overlay;
  const drawable = cat.products.filter((p) => OVERLAY_IDS.includes(p.id));
  const set = (fn: (o: NonNullable<Finding["overlay"]>) => void) => edit(f.id, (ff) => { if (ff.overlay) fn(ff.overlay); }, 300);
  if (!o) {
    return (
      <div className="row small" style={{ gap: 8 }}>
        <span className="muted">Show the fix on the photo:</span>
        <select aria-label="Product to draw" value="" onChange={(e) => e.target.value && edit(f.id, (ff) => (ff.overlay = { productId: e.target.value, x: ff.pin?.x ?? 0.5, y: ff.pin?.y ?? 0.5, w: 0.3, angle: 0 }), 0)} style={{ width: "auto", minHeight: 40 }}>
          <option value="">Choose a product</option>
          {drawable.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </div>
    );
  }
  return (
    <div className="fixctl small">
      <select aria-label="Product drawn" value={o.productId} onChange={(e) => set((x) => (x.productId = e.target.value))} style={{ width: "auto", minHeight: 40 }}>
        {drawable.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
      </select>
      <label className="row" style={{ gap: 6 }}>Size<input type="range" min={5} max={90} value={Math.round(o.w * 100)} onChange={(e) => set((x) => (x.w = Number(e.target.value) / 100))} /></label>
      <div className="seg sm" role="group" aria-label="Direction">
        {[[0, "Flat"], [90, "Upright"], [-30, "Slant"]].map(([v, l]) => <button key={l} type="button" aria-pressed={o.angle === v} onClick={() => set((x) => (x.angle = v as number))}>{l}</button>)}
      </div>
      <button type="button" className="btn quiet small" onClick={() => edit(f.id, (ff) => (ff.overlay = null), 0)}>Remove drawing</button>
    </div>
  );
}

function RoomReview({ a, room, cat, update }: { a: Audit; room: Room; cat: Catalog; update: (fn: (d: Audit) => void, delay?: number) => void }) {
  const fs = room.findings;
  const [placing, setPlacing] = useState<Record<string, boolean>>({});
  const order = [...fs].sort((x, y) => SEV_ORDER[x.severity] - SEV_ORDER[y.severity]);
  const edit = (fid: string, fn: (f: Finding) => void, delay?: number) =>
    update((d) => { const r = d.rooms.find((x) => x.key === room.key)!; const f = r.findings.find((x) => x.id === fid); if (f) fn(f); }, delay);

  function add() {
    update((d) => {
      const r = d.rooms.find((x) => x.key === room.key)!;
      r.findings.push({ id: Math.random().toString(36).slice(2, 10), title: "New hazard", severity: "medium", mediaId: r.media[0]?.id ?? null, pin: null, why: "", fix: "", productIds: [], source: "ot" });
    }, 0);
  }

  return (
    <section className="stack">
      <div className="row"><h2 className="grow">{room.label}</h2><span className="muted small">{fs.filter((f) => !f.hidden).length} shown</span></div>
      {room.notes && <p className="small"><b>Field notes:</b> {room.notes}</p>}
      {room.aiNote && <p className="small muted"><b>AI note:</b> {room.aiNote}</p>}
      {room.goodPoints.length > 0 && <p className="small muted"><b>Done well:</b> {room.goodPoints.join("; ")}</p>}
      {order.map((f) => {
        const m = room.media.find((x) => x.id === f.mediaId);
        const n = order.filter((x) => !x.hidden).indexOf(f) + 1;
        return (
          <div key={f.id} className="card grid2" style={{ alignItems: "start", opacity: f.hidden ? 0.5 : 1 }}>
            <div className="stack" style={{ gap: 8 }}>
              {m ? (
                <Shot src={fileUrl(m.path)} alt={f.title} overlay={f.overlay} pins={f.pin && !f.hidden ? [{ n, x: f.pin.x, y: f.pin.y, sev: f.severity }] : []}
                  onPick={(x, y) => edit(f.id, (ff) => { if (placing[f.id] && ff.overlay) { ff.overlay.x = x; ff.overlay.y = y; } else ff.pin = { x, y }; }, 0)} />
              ) : (
                <div className="muted small">No picture linked. Choose one below.</div>
              )}
              {f.overlay && (
                <div className="seg sm" role="group" aria-label="Tapping the picture moves">
                  <button type="button" aria-pressed={!placing[f.id]} onClick={() => setPlacing({ ...placing, [f.id]: false })}>Tap moves the marker</button>
                  <button type="button" aria-pressed={!!placing[f.id]} onClick={() => setPlacing({ ...placing, [f.id]: true })}>Tap moves the product</button>
                </div>
              )}
              {m && <FixControls f={f} cat={cat} edit={edit} />}
              <span className="muted small">Choose a different picture:</span>
              <div className="row" style={{ gap: 6 }}>
                {room.media.map((mm) => (
                  <button key={mm.id} type="button" onClick={() => edit(f.id, (ff) => { ff.mediaId = mm.id; ff.pin = null; }, 0)} style={{ padding: 0, border: mm.id === f.mediaId ? "3px solid var(--brand)" : "1px solid var(--line)", borderRadius: 8, overflow: "hidden", width: 64, height: 48, background: "none", cursor: "pointer" }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={fileUrl(mm.path)} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
                  </button>
                ))}
              </div>
            </div>
            <div className="stack" style={{ gap: 10 }}>
              <div className="row">
                <select value={f.severity} onChange={(e) => edit(f.id, (ff) => (ff.severity = e.target.value as Severity), 0)} style={{ width: "auto" }}>
                  <option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option>
                </select>
                <span className="pill st-draft">{f.source === "ai" ? "From AI" : "Added by OT"}</span>
                <span className="grow" />
                <button type="button" className="btn quiet small" onClick={() => edit(f.id, (ff) => (ff.hidden = !ff.hidden), 0)}>{f.hidden ? "Show" : "Hide"}</button>
                <button type="button" className="btn quiet small" style={{ color: "var(--high)" }} onClick={() => update((d) => { const r = d.rooms.find((x) => x.key === room.key)!; r.findings = r.findings.filter((x) => x.id !== f.id); if (f.source === "ai") d.review.rejected = [...(d.review.rejected || []), { roomKey: room.key, title: f.aiTitle || f.title }].slice(-100); }, 0)}>Delete</button>
              </div>
              <input type="text" value={f.title} onChange={(e) => edit(f.id, (ff) => (ff.title = e.target.value))} style={{ fontWeight: 700 }} />
              {f.source === "ai" && (f.evidence || f.confidence) && (
                <p className={"small evidence" + (f.confidence === "check" ? " check" : "")}>
                  <b>{f.confidence === "check" ? "AI is unsure, check on site." : f.confidence === "likely" ? "AI: probably." : "AI: clearly seen."}</b> {f.evidence}
                </p>
              )}
              <label className="f small">Why it matters<textarea value={f.why} onChange={(e) => edit(f.id, (ff) => (ff.why = e.target.value))} /></label>
              <label className="f small">What to do<textarea value={f.fix} onChange={(e) => edit(f.id, (ff) => (ff.fix = e.target.value))} /></label>
              <details className="stack" style={{ gap: 6 }}>
                <summary className="small" style={{ fontWeight: 600, cursor: "pointer", minHeight: 32 }}>
                  Products that fix it: {f.productIds.length ? f.productIds.map((id) => cat.products.find((p) => p.id === id)?.name).filter(Boolean).join(", ") : "none chosen"}
                </summary>
                <div className="row" style={{ gap: 6, marginTop: 8 }}>
                  {cat.products.map((p) => {
                    const on = f.productIds.includes(p.id);
                    return (
                      <button key={p.id} type="button" onClick={() => edit(f.id, (ff) => (ff.productIds = on ? ff.productIds.filter((x) => x !== p.id) : [...ff.productIds, p.id]), 0)}
                        className="pill" style={{ border: "1.5px solid " + (on ? "var(--brand)" : "var(--line)"), background: on ? "var(--brand-soft)" : "transparent", color: on ? "var(--brand)" : "var(--mute)", cursor: "pointer", minHeight: 36 }}>
                        {p.name}
                      </button>
                    );
                  })}
                </div>
              </details>
            </div>
          </div>
        );
      })}
      <div><button type="button" className="btn" onClick={add}>Add a hazard in {room.label}</button></div>
    </section>
  );
}
