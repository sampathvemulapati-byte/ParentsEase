"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { api, compressImage, extractFrames, fileUrl, makeSaver, uploadImage } from "@/lib/client";
import { emptyRoom, presetFor, readMobility, SEV_LABEL, SEV_ORDER } from "@/lib/domain";
import type { Audit, MediaItem, Role, Room } from "@/lib/types";
import Shot from "./Shot";
import { HOME_TYPES, TOILET_TYPES } from "@/lib/india";
import { figureKey, shotsFor } from "@/lib/guides";
import { RoomFigure, TestFigure, ToiletFigure } from "./Figures";
import { VoiceField } from "./Voice";
import LifeStep from "./LifeStep";
import { canOT } from "@/lib/roles";

type Step = 0 | 1 | 2 | 3 | 4;
const STEPS = ["The visit", "Walking tests", "Rooms", "Daily life", "Send"];

export default function AuditApp({ id, role, blob }: { id: string; role: Role; blob: { enabled: boolean; access: "public" | "private" } }) {
  const [a, setA] = useState<Audit | null>(null);
  const [err, setErr] = useState("");
  const [step, setStep] = useState<Step>(0);
  const [save, setSave] = useState<{ s: string; msg?: string }>({ s: "saved" });
  const [toast, setToast] = useState("");
  const saver = useMemo(() => makeSaver((s, msg) => setSave({ s, msg })), []);

  useEffect(() => {
    api<{ audit: Audit }>(`/api/audits/${id}`)
      .then((d) => {
        setA(d.audit);
        if (d.audit.consent) setStep(d.audit.rooms.some((r) => r.media.length) ? 2 : 1);
      })
      .catch((e) => setErr(e.message));
  }, [id]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  function update(fn: (d: Audit) => void, delay?: number) {
    setA((prev) => {
      if (!prev) return prev;
      const next: Audit = structuredClone(prev);
      fn(next);
      saver.queue(next, delay);
      return next;
    });
  }

  if (err) return <main className="wrap" style={{ paddingBlock: 32 }}><p style={{ color: "var(--high)" }}>{err}</p><Link href="/">Back to audits</Link></main>;
  if (!a) return <main className="wrap" style={{ paddingBlock: 32 }}><p className="muted">Opening the audit…</p></main>;

  const locked = a.status === "approved";
  const canGo = (s: number) => s === 0 || a.consent;

  return (
    <main className="audit">
      <div className="audit-head">
        <div className="wrap">
          <div className="row" style={{ alignItems: "flex-end" }}>
            <div className="grow">
              <div className="eyebrow-q">Home visit</div>
              <h1>{a.elder.name || "New visit"}</h1>
            </div>
            <span className="saving" aria-live="polite">{save.s === "saving" ? "Saving…" : save.s === "error" ? <span className="err">Not saved: {save.msg}</span> : "Saved"}</span>
          </div>
          <nav className="steps" aria-label="Visit steps">
            {STEPS.map((s, i) => (
              <button key={s} className="stepbtn" aria-current={step === i ? "step" : undefined} data-done={i < step || undefined} disabled={!canGo(i)} onClick={() => setStep(i as Step)}>
                <span className="n">{i + 1}</span><span className="t">{s}</span>
              </button>
            ))}
          </nav>
        </div>
      </div>
      <div className="wrap" style={{ paddingTop: 20, paddingBottom: 120 }}>
      {locked && (
        <div className="card" style={{ marginBottom: 16, borderColor: "var(--teal)" }}>
          This audit is signed off by the OT. <Link href={`/report/${a.id}`}>Open the report</Link>
          {canOT(role) && <> or <Link href={`/audit/${a.id}/review`}>go to review</Link></>}.
        </div>
      )}

      <fieldset disabled={locked} style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
        {step === 0 && <Details a={a} update={update} next={() => { setStep(1); scrollTo(0, 0); }} />}
        {step === 1 && <MobilityStep a={a} update={update} next={() => { setStep(2); scrollTo(0, 0); }} />}
        {step === 2 && <Rooms a={a} update={update} blob={blob} toast={setToast} next={() => { setStep(3); scrollTo(0, 0); }} />}
        {step === 3 && <LifeStep a={a} update={update} next={() => { setStep(4); scrollTo(0, 0); }} />}
        {step === 4 && <Analyse a={a} setA={setA} role={role} flush={() => saver.now(a)} toast={setToast} />}
      </fieldset>
      </div>
      {toast && <div className="toast" role="status">{toast}</div>}
    </main>
  );
}

type Up = (fn: (d: Audit) => void, delay?: number) => void;

function Choice<T extends string>({ value, options, onChange, id }: { value: T | ""; options: { v: T; label: React.ReactNode }[]; onChange: (v: T) => void; id: string }) {
  return (
    <div className="seg" role="group" id={id}>
      {options.map((o) => <button key={o.v} type="button" aria-pressed={value === o.v} onClick={() => onChange(o.v)}>{o.label}</button>)}
    </div>
  );
}

function ActionBar({ children }: { children: React.ReactNode }) {
  return <div className="actionbar"><div className="wrap row">{children}</div></div>;
}

function Details({ a, update, next }: { a: Audit; update: Up; next: () => void }) {
  const t = (fn: (d: Audit, v: string) => void) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => update((d) => fn(d, e.target.value));
  const ready = a.consent && a.elder.name.trim();
  return (
    <section className="stack lg">
      <div className="guide">
        <b>Before you start.</b> Sit with the family for five minutes. Fill this page together, then walk the home room by room.
      </div>

      <div className="block stack">
        <h2>Who are you visiting?</h2>
        <label className="f">Parent's name<input id="elder-name" type="text" autoComplete="off" value={a.elder.name} onChange={t((d, v) => (d.elder.name = v))} /></label>
        <div className="grid2">
          <label className="f">Age<input id="elder-age" type="number" inputMode="numeric" min={40} max={110} value={a.elder.age ?? ""} onChange={t((d, v) => (d.elder.age = v ? Number(v) : null))} /></label>
          <div className="f"><span>Sex</span>
            <Choice id="elder-sex" value={a.elder.sex as any} onChange={(v) => update((d) => (d.elder.sex = v as any), 0)} options={[{ v: "female", label: "Female" }, { v: "male", label: "Male" }, { v: "other", label: "Other" }]} />
          </div>
        </div>
        <VoiceField id="elder-conditions" label="Health, in the family's words" value={a.elder.conditions} onChange={(v) => update((d) => (d.elder.conditions = v))}
          placeholder="Tap Speak and say it: knee pain, diabetes, uses spectacles, fell in the bathroom in March…" />
      </div>

      <div className="block stack">
        <h2>What kind of home is it?</h2>
        <div className="tiles" role="group" id="home-type">
          {HOME_TYPES.map((h) => (
            <button key={h.key} type="button" className="tile" aria-pressed={a.home.type === h.key} onClick={() => update((d) => (d.home.type = h.key), 0)} data-key={h.key}>
              {h.label}
            </button>
          ))}
        </div>
        <label className="f">Which floor? Is there a lift?<input id="home-floor" type="text" value={a.home.floor} onChange={t((d, v) => (d.home.floor = v))} placeholder="e.g. 3rd floor, lift works" /></label>
        <div className="f"><span>Toilets in this home <span className="muted" style={{ fontWeight: 400 }}>(tap every type you see)</span></span>
          <div className="tiles four">
            {TOILET_TYPES.map((tt) => {
              const on = (a.home.toilets || []).includes(tt.key);
              return (
                <button key={tt.key} type="button" id={`toilet-${tt.key}`} className="tile pic" aria-pressed={on}
                  onClick={() => update((d) => { const cur = new Set(d.home.toilets || []); if (on) cur.delete(tt.key); else cur.add(tt.key); d.home.toilets = [...cur]; }, 0)}>
                  <ToiletFigure type={tt.key} />
                  <span>{tt.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <details className="block more">
        <summary><h2>Family and visit details</h2><span className="muted small">Optional, fill if you have time</span></summary>
        <div className="stack" style={{ marginTop: 16 }}>
          <div className="grid2">
            <label className="f">Family contact<input id="fam-name" type="text" value={a.family.name} onChange={t((d, v) => (d.family.name = v))} /></label>
            <label className="f">Relation<input id="fam-rel" type="text" value={a.family.relation} onChange={t((d, v) => (d.family.relation = v))} placeholder="e.g. son in Pune" /></label>
            <label className="f">Phone<input id="fam-phone" type="tel" inputMode="tel" value={a.family.phone} onChange={t((d, v) => (d.family.phone = v))} /></label>
            <label className="f">Lives with<input id="elder-lives" type="text" value={a.elder.livesWith} onChange={t((d, v) => (d.elder.livesWith = v))} placeholder="e.g. spouse; alone in the day" /></label>
            <label className="f">Area<input id="home-area" type="text" value={a.home.area} onChange={t((d, v) => (d.home.area = v))} placeholder="e.g. Jayanagar" /></label>
            <label className="f">Your name<input id="auditor" type="text" value={a.auditor} onChange={t((d, v) => (d.auditor = v))} /></label>
            <label className="f">Visit date<input id="visit-date" type="date" value={a.visitDate} onChange={t((d, v) => (d.visitDate = v))} /></label>
          </div>
        </div>
      </details>

      <label className={"consent" + (a.consent ? " on" : "")}>
        <input id="consent" type="checkbox" checked={a.consent} onChange={(e) => update((d) => (d.consent = e.target.checked), 0)} />
        <span><b>The family agreed.</b> Read this out: “We will take photos and short videos of your home for this safety check. An occupational therapist will look at them. We will keep faces out of the pictures.”</span>
      </label>

      <ActionBar>
        <span className="muted small grow">{!a.elder.name.trim() ? "Add the parent's name to go on." : !a.consent ? "Tick the family's agreement to go on." : "Next, two short walking tests."}</span>
        <button className="btn primary big" disabled={!ready} onClick={next}>Next: walking tests</button>
      </ActionBar>
    </section>
  );
}

function YesNo({ value, onChange, id }: { value: boolean | null; onChange: (v: boolean) => void; id: string }) {
  return (
    <div className="yn" role="group" id={id}>
      <button type="button" aria-pressed={value === true} onClick={() => onChange(true)}>Yes</button>
      <button type="button" aria-pressed={value === false} onClick={() => onChange(false)}>No</button>
    </div>
  );
}

function MobilityStep({ a, update, next }: { a: Audit; update: Up; next: () => void }) {
  const m = a.mobility;
  const [tugRun, setTugRun] = useState<number | null>(null);
  const [tugNow, setTugNow] = useState(0);
  const [chairEnd, setChairEnd] = useState<number | null>(null);
  const [chairCount, setChairCount] = useState(0);
  const [chairLeft, setChairLeft] = useState(30);
  const raf = useRef<any>(null);
  const chairCountRef = useRef(0);
  chairCountRef.current = chairCount;

  useEffect(() => {
    if (tugRun == null && chairEnd == null) return;
    const tick = () => {
      if (tugRun != null) setTugNow((performance.now() - tugRun) / 1000);
      if (chairEnd != null) {
        const left = Math.max(0, (chairEnd - performance.now()) / 1000);
        setChairLeft(left);
        if (left <= 0) {
          setChairEnd(null);
          update((d) => (d.mobility.chairStands = chairCountRef.current), 0);
          return;
        }
      }
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [tugRun, chairEnd]); // eslint-disable-line

  const reads = readMobility(a);

  return (
    <section className="stack lg">
      <div className="guide warn">
        <b>Stay right next to the parent in both tests.</b> Stop if they feel dizzy, have pain or need to hold on. If a test is not safe, skip it. The OT will decide.
      </div>

      <div className="block stack">
        <h2>Ask three questions</h2>
        {([
          ["fellLastYear", "Have you fallen in the past year?"],
          ["feelsUnsteady", "Do you feel unsteady when you stand or walk?"],
          ["worriesAboutFalling", "Do you worry about falling?"],
        ] as const).map(([k, q]) => (
          <div key={k} className="qrow">
            <span>{q}</span>
            <YesNo id={"q-" + k} value={m[k]} onChange={(v) => update((d) => ((d.mobility as any)[k] = v), 0)} />
          </div>
        ))}
      </div>

      <div className="block stack">
        <h2>Test 1: Get up and walk</h2>
        <TestFigure test="tug" />
        <ol className="howto">
          <li>Put a chair with arms against the wall. Mark 3 steps (about 3 metres) in front of it.</li>
          <li>Parent sits back in the chair. Their usual stick or walker is fine.</li>
          <li>Say “Go” and tap <b>Go</b>. They stand, walk to the mark, turn, walk back and sit down.</li>
          <li>Tap <b>Stop</b> the moment they sit.</li>
        </ol>
        <div className="timer">
          <div className="bigtime">{(tugRun != null ? tugNow : m.tugSeconds ?? 0).toFixed(1)}<small> s</small></div>
          {tugRun == null ? (
            <button className="btn primary big" type="button" onClick={() => { setTugNow(0); setTugRun(performance.now()); }}>Go</button>
          ) : (
            <button className="btn big stop" type="button" onClick={() => { const s = (performance.now() - tugRun) / 1000; setTugRun(null); update((d) => (d.mobility.tugSeconds = Math.round(s * 10) / 10), 0); }}>Stop: sat down</button>
          )}
        </div>
        <div className="grid2">
          <label className="f">Or type the seconds<input id="tug-sec" type="number" inputMode="decimal" step="0.1" min={0} value={m.tugSeconds ?? ""} onChange={(e) => update((d) => (d.mobility.tugSeconds = e.target.value ? Number(e.target.value) : null))} /></label>
          <label className="check" style={{ alignSelf: "end", paddingBottom: 12 }}><input id="tug-aid" type="checkbox" checked={m.tugWithAid} onChange={(e) => update((d) => (d.mobility.tugWithAid = e.target.checked))} /> Used a stick or walker</label>
        </div>
      </div>

      <div className="block stack">
        <h2>Test 2: Stand up from a chair</h2>
        <TestFigure test="chair" />
        <ol className="howto">
          <li>Use a chair without arms, against the wall.</li>
          <li>Parent crosses arms on the chest.</li>
          <li>Tap <b>Start 30 seconds</b>, then tap <b>+1</b> every time they stand up fully.</li>
          <li>If they have to push with their hands, stop. The score is 0.</li>
        </ol>
        <div className="timer">
          <div className="bigtime">{chairEnd != null ? chairCount : m.usedArms ? 0 : m.chairStands ?? 0}<small> stands{chairEnd != null && ` · ${Math.ceil(chairLeft)} s left`}</small></div>
          {chairEnd == null ? (
            <button className="btn primary big" type="button" onClick={() => { setChairCount(0); setChairLeft(30); setChairEnd(performance.now() + 30000); }}>Start 30 seconds</button>
          ) : (
            <button className="btn primary big plus" type="button" onClick={() => setChairCount((c) => c + 1)}>+1</button>
          )}
        </div>
        <div className="grid2">
          <label className="f">Or type the count<input id="chair-count" type="number" inputMode="numeric" min={0} value={m.chairStands ?? ""} onChange={(e) => update((d) => (d.mobility.chairStands = e.target.value ? Number(e.target.value) : null))} /></label>
          <label className="check" style={{ alignSelf: "end", paddingBottom: 12 }}><input id="chair-arms" type="checkbox" checked={m.usedArms} onChange={(e) => update((d) => (d.mobility.usedArms = e.target.checked))} /> Had to push with hands</label>
        </div>
      </div>

      <div className="block stack">
        <h2>What did you notice?</h2>
        <div className="grid2">
          <label className="f">Walking aid<input id="walk-aid" type="text" value={m.walkingAid} onChange={(e) => update((d) => (d.mobility.walkingAid = e.target.value))} placeholder="none, stick, walker…" /></label>
          <label className="f">Eyesight<input id="vision" type="text" value={m.vision} onChange={(e) => update((d) => (d.mobility.vision = e.target.value))} placeholder="e.g. cataract in left eye" /></label>
        </div>
        <VoiceField id="mob-notes" label="How they walk and move" value={m.notes} onChange={(v) => update((d) => (d.mobility.notes = v))} placeholder="e.g. holds furniture while walking, shuffles, slow to turn" />
      </div>

      {reads.length > 0 && (
        <div className="stack" style={{ gap: 8 }}>
          {reads.map((r) => (
            <div key={r.label} className="card row"><span className={"pill sev-" + r.level}>{r.level === "high" ? "Risk" : r.level === "medium" ? "Check" : "OK"}</span><b>{r.label}</b><span className="muted">{r.detail}</span></div>
          ))}
        </div>
      )}
      <ActionBar>
        <span className="muted small grow">Next, photograph each room.</span>
        <button className="btn primary big" onClick={next}>Next: rooms</button>
      </ActionBar>
    </section>
  );
}

function Rooms({ a, update, blob, toast, next }: { a: Audit; update: Up; blob: { enabled: boolean; access: "public" | "private" }; toast: (s: string) => void; next: () => void }) {
  const [key, setKey] = useState<string | null>(null);
  const [busy, setBusy] = useState("");
  const [keepVideo, setKeepVideo] = useState(blob.enabled);
  const [newRoom, setNewRoom] = useState("");
  const [activeShot, setActiveShot] = useState(0);
  const room = key ? a.rooms.find((r) => r.key === key) || null : null;

  function addMedia(items: MediaItem[], roomKey: string, videoPath?: string) {
    update((d) => {
      const r = d.rooms.find((x) => x.key === roomKey);
      if (!r) return;
      r.media.push(...items);
      if (videoPath) r.videos.push({ path: videoPath, createdAt: new Date().toISOString() });
    }, 0);
  }

  async function onPhotos(files: FileList | null, caption?: string) {
    if (!files?.length || !room) return;
    const roomKey = room.key;
    const list = Array.from(files);
    const items: MediaItem[] = [];
    try {
      for (let i = 0; i < list.length; i++) {
        setBusy(list.length > 1 ? `Saving photo ${i + 1} of ${list.length}…` : "Saving the photo…");
        const small = await compressImage(list[i]);
        items.push(await uploadImage(a.id, small, { kind: "photo", ...(caption ? { caption } : {}) }));
      }
      toast(caption ? `Saved: ${caption}` : `${items.length} photo${items.length > 1 ? "s" : ""} saved`);
    } catch (e: any) {
      toast(e.message);
    } finally {
      if (items.length) addMedia(items, roomKey);
      setBusy("");
    }
  }

  async function onVideo(files: FileList | null) {
    const file = files?.[0];
    if (!file || !room) return;
    const roomKey = room.key;
    let videoPath: string | undefined;
    const items: MediaItem[] = [];
    try {
      if (keepVideo && blob.enabled) {
        setBusy("Uploading the video…");
        const { upload } = await import("@vercel/blob/client");
        const ext = (file.name.split(".").pop() || "mp4").replace(/[^a-z0-9]/gi, "").slice(0, 5) || "mp4";
        const r = await upload(`audits/${a.id}/video/${roomKey}.${ext}`, file, { access: blob.access, handleUploadUrl: "/api/video-upload", multipart: file.size > 20e6 });
        videoPath = r.pathname;
      }
      setBusy("Taking pictures from the video…");
      const frames = await extractFrames(file, (i, n) => setBusy(`Picture ${i} of ${n}…`));
      for (let i = 0; i < frames.length; i++) {
        setBusy(`Saving picture ${i + 1} of ${frames.length}…`);
        items.push(await uploadImage(a.id, frames[i].blob, { kind: "frame", t: String(frames[i].t), ...(videoPath ? { videoPath } : {}) }));
      }
      toast(`${items.length} pictures taken from the video`);
    } catch (e: any) {
      toast(e.message || "The video could not be read.");
    } finally {
      if (items.length || videoPath) addMedia(items, roomKey, videoPath);
      setBusy("");
    }
  }

  function removeMedia(mid: string) {
    if (!room) return;
    update((d) => {
      const r = d.rooms.find((x) => x.key === room.key)!;
      r.media = r.media.filter((m) => m.id !== mid);
      r.findings.forEach((f) => { if (f.mediaId === mid) { f.mediaId = null; f.pin = null; } });
    }, 0);
  }

  function addRoom() {
    const label = newRoom.trim();
    if (!label) return;
    const k = "custom-" + label.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 24) + "-" + Math.random().toString(36).slice(2, 5);
    update((d) => { d.rooms.push(emptyRoom(k, label)); }, 0);
    setNewRoom("");
    setActiveShot(0);
    setKey(k);
  }

  const done = a.rooms.filter((r) => r.media.length || r.skipped).length;
  const open = (k: string) => { setKey(k); setActiveShot(0); scrollTo(0, 0); };

  if (!room) {
    const nextRoom = a.rooms.find((r) => !r.media.length && !r.skipped);
    return (
      <section className="stack lg">
        <div className="guide"><b>Walk the home in this order.</b> Tap a room. The app shows where to stand and which photos to take. Tap “Not in this home” for rooms they don't have.</div>
        <div className="row"><b>{done} of {a.rooms.length} rooms done</b><div className="bar grow" style={{ maxWidth: 320 }}><i style={{ width: (done / a.rooms.length) * 100 + "%" }} /></div></div>
        <ol className="roomlist2">
          {a.rooms.map((r) => {
            const shots = shotsFor(r.key);
            const got = shots.filter((s) => r.media.some((m) => m.caption === s.title)).length;
            const state = r.skipped ? "skip" : r.media.length ? "done" : "todo";
            return (
              <li key={r.key}>
                <button className="roomrow" data-state={state} onClick={() => open(r.key)}>
                  <span className="tick" aria-hidden="true">{state === "done" ? "✓" : state === "skip" ? "–" : ""}</span>
                  <span className="grow"><b>{r.label}</b><span className="small muted">{r.skipped ? "Not in this home" : r.media.length ? `${r.media.length} pictures${got < shots.length ? `, ${shots.length - got} guided photos left` : ""}` : `${shots.length} photos to take`}</span></span>
                  <span className="chev" aria-hidden="true">›</span>
                </button>
              </li>
            );
          })}
        </ol>
        <div className="row">
          <input id="new-room" type="text" value={newRoom} onChange={(e) => setNewRoom(e.target.value)} placeholder="Another room, e.g. second bathroom" style={{ maxWidth: 360 }} />
          <button className="btn" type="button" onClick={addRoom} disabled={!newRoom.trim()}>Add room</button>
        </div>
        <ActionBar>
          {nextRoom ? <button className="btn big grow-sm" onClick={() => open(nextRoom.key)}>Next room: {nextRoom.label}</button> : <span className="muted small grow">All rooms are done.</span>}
          <button className={"btn big" + (nextRoom ? "" : " primary")} onClick={next}>Next: daily life</button>
        </ActionBar>
      </section>
    );
  }

  const shots = shotsFor(room.key);
  const idx = a.rooms.findIndex((r) => r.key === room.key);
  const after = a.rooms.slice(idx + 1).find((r) => !r.skipped) || null;

  return (
    <section className="stack lg">
      <div className="row">
        <button className="btn quiet" onClick={() => setKey(null)}>‹ All rooms</button>
        <span className="grow" />
        <span className="muted small">Room {idx + 1} of {a.rooms.length}</span>
      </div>
      <div className="row"><h2 className="grow roomtitle">{room.label}</h2></div>

      {room.skipped ? (
        <div className="block stack">
          <p>Marked as not in this home.</p>
          <div><button className="btn" onClick={() => update((d) => { d.rooms.find((x) => x.key === room.key)!.skipped = false; }, 0)}>This room is there after all</button></div>
        </div>
      ) : (
        <>
          <div className="roomguide">
            <div className="figwrap"><RoomFigure room={figureKey(room.key)} active={activeShot} count={shots.length} /><span className="small muted">Seen from above. Stand at each number and point the phone the way the shade shows.</span></div>
            <ol className="shots">
              {shots.map((s, i) => {
                const m = room.media.filter((x) => x.caption === s.title);
                return (
                  <li key={s.title} className={"shot-item" + (m.length ? " got" : "") + (activeShot === i ? " active" : "")} onClick={() => setActiveShot(i)}>
                    <span className="num">{m.length ? "✓" : i + 1}</span>
                    <div className="grow">
                      <b>{s.title}</b>
                      <span className="small muted">{s.tip}</span>
                      {m.length > 0 && (
                        <div className="mini">
                          {m.map((x) => (
                            <span key={x.id} className="minithumb">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src={fileUrl(x.path)} alt={s.title} />
                              <button aria-label="Remove photo" onClick={(e) => { e.stopPropagation(); removeMedia(x.id); }}>×</button>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    <label className={"btn " + (m.length ? "" : "primary")} style={{ cursor: busy ? "wait" : "pointer" }} onClick={(e) => { e.stopPropagation(); setActiveShot(i); }}>
                      {m.length ? "Retake" : "Take photo"}
                      <input className="shot-input" type="file" accept="image/*" capture="environment" hidden disabled={!!busy}
                        onChange={(e) => { onPhotos(e.target.files, s.title); e.target.value = ""; setActiveShot(Math.min(i + 1, shots.length - 1)); }} />
                    </label>
                  </li>
                );
              })}
            </ol>
          </div>
          {busy && <p className="busy" aria-live="polite">{busy}</p>}

          <VoiceField id="room-notes" label="Tell the OT what the photos can't show" value={room.notes}
            onChange={(v) => update((d) => { d.rooms.find((x) => x.key === room.key)!.notes = v; })}
            placeholder="Tap Speak: holds the tap to get up from the toilet; floor stays wet after bathing; switch is outside the door"
            hint="You can speak in English, Hindi, Kannada, Telugu or Tamil." />

          <details className="block more">
            <summary><b>Something else to show? Add more photos or a video</b></summary>
            <div className="stack" style={{ marginTop: 14 }}>
              <div className="row">
                <label className="btn">
                  More photos
                  <input id="photo-input" type="file" accept="image/*" capture="environment" multiple hidden disabled={!!busy} onChange={(e) => { onPhotos(e.target.files); e.target.value = ""; }} />
                </label>
                <label className="btn">
                  Short video
                  <input id="video-input" type="file" accept="video/*" capture="environment" hidden disabled={!!busy} onChange={(e) => { onVideo(e.target.files); e.target.value = ""; }} />
                </label>
                {blob.enabled && <label className="check small"><input type="checkbox" checked={keepVideo} onChange={(e) => setKeepVideo(e.target.checked)} /> Keep the video for the OT</label>}
              </div>
              <p className="muted small">A 10 to 20 second video, walking slowly, works best. The app takes pictures from it. The AI reads up to 10 pictures a room.</p>
              {room.media.filter((m) => !shots.some((s) => s.title === m.caption)).length > 0 && (
                <div className="thumbs">
                  {room.media.filter((m) => !shots.some((s) => s.title === m.caption)).map((m) => (
                    <div className="thumb" key={m.id}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={fileUrl(m.path)} alt={room.label} loading="lazy" />
                      <span className="tag">{m.kind === "frame" ? `Video ${Math.round(m.t || 0)}s` : "Photo"}</span>
                      <button className="x" aria-label="Remove picture" onClick={() => removeMedia(m.id)}>×</button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </details>
        </>
      )}

      <ActionBar>
        {!room.skipped && !room.media.length && <button id="skip-room" className="btn quiet" onClick={() => { update((d) => { d.rooms.find((x) => x.key === room.key)!.skipped = true; }, 0); after ? open(after.key) : setKey(null); }}>Not in this home</button>}
        <span className="grow" />
        <button className="btn primary big" onClick={() => (after ? open(after.key) : setKey(null))}>{after ? `Done. Next: ${after.label}` : "Done. See all rooms"}</button>
      </ActionBar>
    </section>
  );
}

function Analyse({ a, setA, role, flush, toast }: { a: Audit; setA: (a: Audit) => void; role: Role; flush: () => Promise<void>; toast: (s: string) => void }) {
  const rooms = a.rooms.filter((r) => !r.skipped && (r.media.length || r.notes.trim()));
  const [prog, setProg] = useState<{ i: number; n: number; label: string } | null>(null);
  const [errs, setErrs] = useState<string[]>([]);

  async function run(only?: string) {
    setErrs([]);
    await flush();
    const list = only ? rooms.filter((r) => r.key === only) : rooms;
    let cur = a;
    const problems: string[] = [];
    for (let i = 0; i < list.length; i++) {
      setProg({ i: i + 1, n: list.length + 1, label: `Looking at ${list[i].label}…` });
      try {
        const { room } = await api<{ room: Room }>(`/api/audits/${a.id}/analyze`, { method: "POST", body: JSON.stringify({ roomKey: list[i].key }) });
        cur = { ...cur, rooms: cur.rooms.map((r) => (r.key === room.key ? room : r)) };
        setA(cur);
      } catch (e: any) {
        problems.push(`${list[i].label}: ${e.message}`);
      }
    }
    setProg({ i: list.length + 1, n: list.length + 1, label: "Writing the summary…" });
    try {
      const { audit } = await api<{ audit: Audit }>(`/api/audits/${a.id}/summarize`, { method: "POST" });
      setA(audit);
    } catch (e: any) {
      problems.push(`Summary: ${e.message}`);
    }
    setErrs(problems);
    setProg(null);
    toast(problems.length ? "Finished with some problems" : role === "field" ? "Analysis done and sent to the OT" : "Analysis done");
  }

  const total = a.rooms.reduce((n, r) => n + r.findings.filter((f) => !f.hidden).length, 0);

  return (
    <section className="stack">
      <div className="panel stack">
        <h2>{a.summary ? "Sent to the OT" : "Send this visit to the OT"}</h2>
        <p className="muted">{rooms.length} rooms have photos or notes. The app checks each room for fall risks, then the OT reviews everything before the family sees it. Keep this screen open for a few minutes.</p>
        {prog ? (
          <div className="stack" style={{ gap: 8 }} aria-live="polite">
            <b>{prog.label}</b>
            <div className="bar"><i style={{ width: (prog.i / prog.n) * 100 + "%" }} /></div>
            <span className="muted small">This takes about 20 to 40 seconds a room. Keep this screen open.</span>
          </div>
        ) : (
          <div className="row">
            <button className="btn primary big" disabled={!rooms.length} onClick={() => run()}>{a.summary ? "Check all rooms again" : "Send to the OT"}</button>
            {canOT(role) && <Link className="btn big" href={`/audit/${a.id}/review`}>Go to review</Link>}
          </div>
        )}
        {errs.length > 0 && <div className="card" style={{ borderColor: "var(--high)" }}>{errs.map((e) => <p key={e} style={{ color: "var(--high)" }}>{e}</p>)}</div>}
      </div>

      {a.summary && (
        <div className="card stack">
          <div className="row"><span className={"pill sev-" + a.summary.overall}>{SEV_LABEL[a.summary.overall]} risk</span><b>{total} hazards found</b>{a.status === "review" && <span className="pill st-review">Waiting for OT</span>}</div>
          <p>{a.summary.headline}</p>
        </div>
      )}

      {rooms.map((r) => {
        const fs = r.findings.filter((f) => !f.hidden).sort((x, y) => SEV_ORDER[x.severity] - SEV_ORDER[y.severity]);
        return (
          <div key={r.key} className="stack" style={{ gap: 10 }}>
            <div className="row"><h3 className="grow">{r.label}</h3>{r.analysedAt && !prog && <button className="btn quiet small" onClick={() => run(r.key)}>Analyse this room again</button>}</div>
            {!r.analysedAt && <p className="muted small">Not analysed yet.</p>}
            {r.aiNote && <p className="muted small">AI note: {r.aiNote}</p>}
            {fs.map((f, i) => {
              const m = r.media.find((x) => x.id === f.mediaId);
              return (
                <div key={f.id} className="card grid2" style={{ alignItems: "start" }}>
                  {m ? <Shot src={fileUrl(m.path)} alt={f.title} pins={f.pin ? [{ n: i + 1, x: f.pin.x, y: f.pin.y, sev: f.severity }] : []} /> : <div className="muted small">No picture linked</div>}
                  <div className="stack" style={{ gap: 8 }}>
                    <div className="row"><span className={"pill sev-" + f.severity}>{i + 1} · {SEV_LABEL[f.severity]}</span></div>
                    <h3>{f.title}</h3>
                    <p><b>Why it matters:</b> {f.why}</p>
                    <p><b>What to do:</b> {f.fix}</p>
                  </div>
                </div>
              );
            })}
          </div>
        );
      })}
    </section>
  );
}
