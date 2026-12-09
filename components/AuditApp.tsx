"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { api, compressImage, extractFrames, fileUrl, makeSaver, uploadImage } from "@/lib/client";
import { emptyRoom, presetFor, readMobility, SEV_LABEL, SEV_ORDER } from "@/lib/domain";
import type { Audit, MediaItem, Role, Room } from "@/lib/types";
import Shot from "./Shot";
import { HOME_TYPES, TOILET_TYPES } from "@/lib/india";

type Step = 0 | 1 | 2 | 3;
const STEPS = ["Visit details", "Mobility tests", "Rooms", "Analyse and send"];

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
    <main className="wrap" style={{ paddingBottom: 80 }}>
      <div className="row" style={{ paddingTop: 20 }}>
        <div className="grow">
          <h1>{a.elder.name || "New audit"}</h1>
          <div className="muted small">{[a.home.area, a.auditor && `Visit by ${a.auditor}`].filter(Boolean).join(" · ")}</div>
        </div>
        <span className="saving" aria-live="polite">{save.s === "saving" ? "Saving…" : save.s === "error" ? <span style={{ color: "var(--high)" }}>Not saved: {save.msg}</span> : "All changes saved"}</span>
      </div>

      {locked && (
        <div className="card" style={{ marginTop: 16, borderColor: "var(--brand)" }}>
          This audit is signed off by the OT. <Link href={`/report/${a.id}`}>Open the report</Link>
          {role === "ot" && <> or <Link href={`/audit/${a.id}/review`}>go to review</Link></>}.
        </div>
      )}

      <nav className="tabs" aria-label="Audit steps">
        {STEPS.map((s, i) => (
          <button key={s} className="tab" aria-current={step === i ? "step" : undefined} disabled={!canGo(i)} onClick={() => setStep(i as Step)}>
            <span className="n">{i + 1}</span>
            {s}
          </button>
        ))}
      </nav>

      <fieldset disabled={locked} style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
        {step === 0 && <Details a={a} update={update} next={() => setStep(1)} />}
        {step === 1 && <MobilityStep a={a} update={update} next={() => setStep(2)} />}
        {step === 2 && <Rooms a={a} update={update} blob={blob} toast={setToast} next={() => setStep(3)} />}
        {step === 3 && <Analyse a={a} setA={setA} role={role} flush={() => saver.now(a)} toast={setToast} />}
      </fieldset>
      {toast && <div className="toast" role="status">{toast}</div>}
    </main>
  );
}

type Up = (fn: (d: Audit) => void, delay?: number) => void;

function Details({ a, update, next }: { a: Audit; update: Up; next: () => void }) {
  const t = (fn: (d: Audit, v: string) => void) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => update((d) => fn(d, e.target.value));
  return (
    <section className="stack">
      <div className="panel stack">
        <h2>The parent</h2>
        <div className="grid3">
          <label className="f">Name<input id="elder-name" type="text" value={a.elder.name} onChange={t((d, v) => (d.elder.name = v))} /></label>
          <label className="f">Age<input id="elder-age" type="number" inputMode="numeric" min={40} max={110} value={a.elder.age ?? ""} onChange={t((d, v) => (d.elder.age = v ? Number(v) : null))} /></label>
          <label className="f">Sex
            <select id="elder-sex" value={a.elder.sex} onChange={t((d, v) => (d.elder.sex = v as any))}>
              <option value="">Choose</option><option value="female">Female</option><option value="male">Male</option><option value="other">Other</option>
            </select>
          </label>
        </div>
        <label className="f">Lives with<input id="elder-lives" type="text" value={a.elder.livesWith} onChange={t((d, v) => (d.elder.livesWith = v))} placeholder="e.g. spouse; alone during the day" /></label>
        <label className="f">Health and mobility, as told by the family
          <textarea id="elder-conditions" value={a.elder.conditions} onChange={t((d, v) => (d.elder.conditions = v))} placeholder="e.g. knee pain, diabetes, uses spectacles, one fall in the bathroom in March" />
        </label>
      </div>
      <div className="panel stack">
        <h2>Family and home</h2>
        <div className="grid3">
          <label className="f">Family contact<input id="fam-name" type="text" value={a.family.name} onChange={t((d, v) => (d.family.name = v))} /></label>
          <label className="f">Relation<input id="fam-rel" type="text" value={a.family.relation} onChange={t((d, v) => (d.family.relation = v))} placeholder="e.g. son in Pune" /></label>
          <label className="f">Phone<input id="fam-phone" type="tel" value={a.family.phone} onChange={t((d, v) => (d.family.phone = v))} /></label>
          <label className="f">Area<input id="home-area" type="text" value={a.home.area} onChange={t((d, v) => (d.home.area = v))} /></label>
          <label className="f">Home type
            <select id="home-type" value={a.home.type} onChange={t((d, v) => (d.home.type = v))}>
              <option value="">Choose</option>
              {HOME_TYPES.map((h) => <option key={h.key} value={h.key}>{h.label}</option>)}
              {a.home.type && !HOME_TYPES.some((h) => h.key === a.home.type) && <option value={a.home.type}>{a.home.type}</option>}
            </select>
          </label>
          <label className="f">Floor and lift<input id="home-floor" type="text" value={a.home.floor} onChange={t((d, v) => (d.home.floor = v))} placeholder="e.g. 3rd floor, lift" /></label>
          <label className="f">Field expert<input id="auditor" type="text" value={a.auditor} onChange={t((d, v) => (d.auditor = v))} /></label>
          <label className="f">Visit date<input id="visit-date" type="date" value={a.visitDate} onChange={t((d, v) => (d.visitDate = v))} /></label>
        </div>
        <div className="stack" style={{ gap: 6 }}>
          <b className="small">Toilets in this home (tick all that are there)</b>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px 18px" }}>
            {TOILET_TYPES.map((tt) => (
              <label key={tt.key} className="check small">
                <input type="checkbox" id={`toilet-${tt.key}`} checked={(a.home.toilets || []).includes(tt.key)}
                  onChange={(e) => update((d) => {
                    const cur = new Set(d.home.toilets || []);
                    if (e.target.checked) cur.add(tt.key); else cur.delete(tt.key);
                    d.home.toilets = [...cur];
                  })} /> {tt.label}
              </label>
            ))}
          </div>
        </div>
      </div>
      <div className="panel stack" style={{ background: a.consent ? "var(--brand-soft)" : "var(--med-soft)" }}>
        <label className="check">
          <input id="consent" type="checkbox" checked={a.consent} onChange={(e) => update((d) => (d.consent = e.target.checked), 0)} />
          <span>The parent and family agreed that ParentsEase may photograph and film the home for this safety audit, and that an occupational therapist will review the pictures. Faces will be kept out of the frame where possible.</span>
        </label>
      </div>
      <div className="row"><button className="btn primary big" disabled={!a.consent} onClick={next}>Next: mobility tests</button>{!a.consent && <span className="muted">Consent is needed before photos.</span>}</div>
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
    <section className="stack">
      <div className="card" style={{ borderColor: "var(--med)" }}>
        <b>Stand right next to the parent during both tests.</b> <span className="muted">Stop if they feel dizzy, have pain, or need to hold on. Skip a test if it is not safe; the OT will decide.</span>
      </div>
      <div className="grid2">
        <div className="panel stack">
          <h2>Timed Up and Go</h2>
          <p className="muted small">Seated in a chair with arms. On “Go”, they stand, walk 3 metres at their normal pace, turn, walk back and sit down. Their usual walking aid is allowed.</p>
          <div className="bigtime">{(tugRun != null ? tugNow : m.tugSeconds ?? 0).toFixed(1)}<span style={{ fontSize: 28 }}> s</span></div>
          <div className="row">
            {tugRun == null ? (
              <button className="btn primary big" type="button" onClick={() => { setTugNow(0); setTugRun(performance.now()); }}>Go</button>
            ) : (
              <button className="btn big" type="button" style={{ background: "var(--high)", color: "#fff", borderColor: "var(--high)" }} onClick={() => { const s = (performance.now() - tugRun) / 1000; setTugRun(null); update((d) => (d.mobility.tugSeconds = Math.round(s * 10) / 10), 0); }}>Stop: sat down</button>
            )}
          </div>
          <label className="f">Or type the seconds<input id="tug-sec" type="number" step="0.1" min={0} value={m.tugSeconds ?? ""} onChange={(e) => update((d) => (d.mobility.tugSeconds = e.target.value ? Number(e.target.value) : null))} /></label>
          <label className="check"><input id="tug-aid" type="checkbox" checked={m.tugWithAid} onChange={(e) => update((d) => (d.mobility.tugWithAid = e.target.checked))} /> Used a walking aid</label>
        </div>
        <div className="panel stack">
          <h2>30-second chair stand</h2>
          <p className="muted small">Chair without arms against a wall. Arms crossed on the chest. Count each full stand in 30 seconds. If they must push with their arms, stop: the score is 0.</p>
          <div className="row" style={{ alignItems: "baseline" }}>
            <div className="bigtime">{chairEnd != null ? chairCount : m.usedArms ? 0 : m.chairStands ?? 0}</div>
            <span className="muted">stands{chairEnd != null && ` · ${Math.ceil(chairLeft)} s left`}</span>
          </div>
          <div className="row">
            {chairEnd == null ? (
              <button className="btn primary big" type="button" onClick={() => { setChairCount(0); setChairLeft(30); setChairEnd(performance.now() + 30000); }}>Start 30 s</button>
            ) : (
              <button className="btn primary big" type="button" style={{ minWidth: 200 }} onClick={() => setChairCount((c) => c + 1)}>+1 stand</button>
            )}
          </div>
          <label className="f">Or type the count<input id="chair-count" type="number" min={0} value={m.chairStands ?? ""} onChange={(e) => update((d) => (d.mobility.chairStands = e.target.value ? Number(e.target.value) : null))} /></label>
          <label className="check"><input id="chair-arms" type="checkbox" checked={m.usedArms} onChange={(e) => update((d) => (d.mobility.usedArms = e.target.checked))} /> Had to use arms to stand</label>
        </div>
      </div>
      <div className="panel stack">
        <h2>Three key questions</h2>
        {([
          ["fellLastYear", "Has your parent fallen in the past year?"],
          ["feelsUnsteady", "Do they feel unsteady when standing or walking?"],
          ["worriesAboutFalling", "Do they worry about falling?"],
        ] as const).map(([k, q]) => (
          <div key={k} className="row" style={{ justifyContent: "space-between" }}>
            <span style={{ fontWeight: 600 }}>{q}</span>
            <YesNo id={"q-" + k} value={m[k]} onChange={(v) => update((d) => ((d.mobility as any)[k] = v), 0)} />
          </div>
        ))}
        <div className="grid2">
          <label className="f">Walking aid used<input id="walk-aid" type="text" value={m.walkingAid} onChange={(e) => update((d) => (d.mobility.walkingAid = e.target.value))} placeholder="none, stick, walker…" /></label>
          <label className="f">Vision<input id="vision" type="text" value={m.vision} onChange={(e) => update((d) => (d.mobility.vision = e.target.value))} placeholder="e.g. cataract in left eye" /></label>
        </div>
        <label className="f">What you noticed<textarea id="mob-notes" value={m.notes} onChange={(e) => update((d) => (d.mobility.notes = e.target.value))} placeholder="e.g. holds furniture while walking, shuffles, slow to turn" /></label>
      </div>
      {reads.length > 0 && (
        <div className="stack" style={{ gap: 8 }}>
          {reads.map((r) => (
            <div key={r.label} className="card row"><span className={"pill sev-" + r.level}>{r.level === "high" ? "Risk" : r.level === "medium" ? "Check" : "OK"}</span><b>{r.label}</b><span className="muted">{r.detail}</span></div>
          ))}
        </div>
      )}
      <div><button className="btn primary big" onClick={next}>Next: rooms</button></div>
    </section>
  );
}

function Rooms({ a, update, blob, toast, next }: { a: Audit; update: Up; blob: { enabled: boolean; access: "public" | "private" }; toast: (s: string) => void; next: () => void }) {
  const [key, setKey] = useState(a.rooms[0]?.key);
  const [busy, setBusy] = useState("");
  const [keepVideo, setKeepVideo] = useState(blob.enabled);
  const [newRoom, setNewRoom] = useState("");
  const room = a.rooms.find((r) => r.key === key) || a.rooms[0];
  const preset = presetFor(room.key);

  function addMedia(items: MediaItem[], roomKey: string, videoPath?: string) {
    update((d) => {
      const r = d.rooms.find((x) => x.key === roomKey);
      if (!r) return;
      r.media.push(...items);
      if (videoPath) r.videos.push({ path: videoPath, createdAt: new Date().toISOString() });
    }, 0);
  }

  async function onPhotos(files: FileList | null) {
    if (!files?.length) return;
    const roomKey = room.key;
    const list = Array.from(files);
    const items: MediaItem[] = [];
    try {
      for (let i = 0; i < list.length; i++) {
        setBusy(`Uploading photo ${i + 1} of ${list.length}…`);
        const small = await compressImage(list[i]);
        items.push(await uploadImage(a.id, small, { kind: "photo" }));
      }
      toast(`${items.length} photo${items.length > 1 ? "s" : ""} added`);
    } catch (e: any) {
      toast(e.message);
    } finally {
      if (items.length) addMedia(items, roomKey);
      setBusy("");
    }
  }

  async function onVideo(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;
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
      setBusy("Taking screenshots from the video…");
      const frames = await extractFrames(file, (i, n) => setBusy(`Screenshot ${i} of ${n}…`));
      for (let i = 0; i < frames.length; i++) {
        setBusy(`Uploading screenshot ${i + 1} of ${frames.length}…`);
        items.push(await uploadImage(a.id, frames[i].blob, { kind: "frame", t: String(frames[i].t), ...(videoPath ? { videoPath } : {}) }));
      }
      toast(`${items.length} screenshots taken from the video`);
    } catch (e: any) {
      toast(e.message || "Video could not be processed.");
    } finally {
      if (items.length || videoPath) addMedia(items, roomKey, videoPath);
      setBusy("");
    }
  }

  function removeMedia(mid: string) {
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
    setKey(k);
    setNewRoom("");
  }

  const done = a.rooms.filter((r) => r.media.length || r.skipped).length;

  return (
    <section className="stack">
      <div className="row"><b>{done} of {a.rooms.length} rooms done</b><div className="bar grow" style={{ maxWidth: 320 }}><i style={{ width: (done / a.rooms.length) * 100 + "%" }} /></div></div>
      <div className="roomlist" role="list">
        {a.rooms.map((r) => (
          <button key={r.key} className="roomchip" aria-pressed={r.key === room.key} onClick={() => setKey(r.key)}>
            <b>{r.label}</b>
            <span>{r.skipped ? "Skipped" : r.media.length ? `${r.media.length} pictures` : "Not started"}</span>
          </button>
        ))}
      </div>

      <div className="panel stack">
        <div className="row"><h2 className="grow">{room.label}</h2>
          <label className="check" style={{ fontWeight: 600 }}><input id="skip-room" type="checkbox" checked={!!room.skipped} onChange={(e) => update((d) => { d.rooms.find((x) => x.key === room.key)!.skipped = e.target.checked; }, 0)} /> Not in this home</label>
        </div>
        {preset && <p className="muted"><b style={{ color: "var(--ink)" }}>Capture:</b> {preset.look}</p>}

        {!room.skipped && (
          <>
            <div className="row">
              <label className="btn primary big" style={{ cursor: busy ? "wait" : "pointer" }}>
                Add photos
                <input id="photo-input" type="file" accept="image/*" capture="environment" multiple hidden disabled={!!busy} onChange={(e) => { onPhotos(e.target.files); e.target.value = ""; }} />
              </label>
              <label className="btn big" style={{ cursor: busy ? "wait" : "pointer" }}>
                Add a short video
                <input id="video-input" type="file" accept="video/*" capture="environment" hidden disabled={!!busy} onChange={(e) => { onVideo(e.target.files); e.target.value = ""; }} />
              </label>
              {blob.enabled && <label className="check small"><input type="checkbox" checked={keepVideo} onChange={(e) => setKeepVideo(e.target.checked)} /> Keep the original video for the OT</label>}
            </div>
            <p className="muted small">Videos of 10 to 20 seconds work best: walk slowly through the room. The app takes screenshots from the video automatically. The AI reads up to 10 pictures a room, so keep the clearest ones.</p>
            {busy && <p style={{ fontWeight: 700, color: "var(--brand)" }} aria-live="polite">{busy}</p>}
            {room.media.length > 0 && (
              <div className="thumbs">
                {room.media.map((m) => (
                  <div className="thumb" key={m.id}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={fileUrl(m.path)} alt={room.label} loading="lazy" />
                    <span className="tag">{m.kind === "frame" ? `Video ${Math.round(m.t || 0)}s` : "Photo"}</span>
                    <button className="x" aria-label="Remove picture" onClick={() => removeMedia(m.id)}>×</button>
                  </div>
                ))}
              </div>
            )}
            <label className="f">Notes for the OT
              <textarea id="room-notes" value={room.notes} onChange={(e) => update((d) => { d.rooms.find((x) => x.key === room.key)!.notes = e.target.value; })} placeholder="What you saw that the pictures may not show: e.g. holds the tap to get up from the toilet; floor stays wet after bathing; light switch is outside the door" />
            </label>
          </>
        )}
      </div>

      <div className="row">
        <input id="new-room" type="text" value={newRoom} onChange={(e) => setNewRoom(e.target.value)} placeholder="Another room, e.g. second bathroom" style={{ maxWidth: 340 }} />
        <button className="btn" type="button" onClick={addRoom} disabled={!newRoom.trim()}>Add room</button>
        <span className="grow" />
        <button className="btn primary big" onClick={next}>Next: analyse</button>
      </div>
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
        <h2>{a.summary ? "Analysis is ready" : "Ready to analyse"}</h2>
        <p className="muted">{rooms.length} rooms have pictures or notes. The AI looks at each room against Indian home fall-safety checks, then writes a summary. The OT reviews everything before the family sees it.</p>
        {prog ? (
          <div className="stack" style={{ gap: 8 }} aria-live="polite">
            <b>{prog.label}</b>
            <div className="bar"><i style={{ width: (prog.i / prog.n) * 100 + "%" }} /></div>
            <span className="muted small">This takes about 20 to 40 seconds a room. Keep this screen open.</span>
          </div>
        ) : (
          <div className="row">
            <button className="btn primary big" disabled={!rooms.length} onClick={() => run()}>{a.summary ? "Analyse all rooms again" : "Analyse and send to the OT"}</button>
            {role === "ot" && <Link className="btn big" href={`/audit/${a.id}/review`}>Go to review</Link>}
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
