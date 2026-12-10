"use client";
import { useState } from "react";
import type { Audit, LifeArea } from "@/lib/types";
import { AREAS, answered, emptyLife, lifeOf, readArea, LEVEL_LABEL, type AreaDef } from "@/lib/needs";
import { VoiceField } from "./Voice";

type Up = (fn: (d: Audit) => void, delay?: number) => void;

// Simple line icons, one per area, drawn in the brand's figure style.
export function NeedIcon({ k, size = 34 }: { k: string; size?: number }) {
  const p = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  const body: Record<string, React.ReactNode> = {
    food: <><circle cx="16" cy="17" r="8" {...p} /><circle cx="16" cy="17" r="4.5" {...p} /><path d="M4 7v7M2.5 7v4a1.5 1.5 0 0 0 3 0V7M4 14v12M28 6c-2 1-3 4-3 8h3v12" {...p} /></>,
    cleaning: <><path d="M20 3l-6 14M9 17h10l2 4-3 8H7l-1-8z" {...p} /><path d="M10 22v6M14 22v6M18 22v5" {...p} /></>,
    disinfect: <><path d="M11 10h7v4l3 3v11a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V17l3-3z" {...p} /><path d="M12 10V6h5M17 6h4M23 4l2-1M23 7h3M23 10l2 1" {...p} /><path d="M12 21h5M14.5 18.5v5" {...p} /></>,
    laundry: <><path d="M11 4l-6 3 2 6 3-1v16h12V12l3 1 2-6-6-3c-.5 2-2 3-5 3s-4.5-1-5-3z" {...p} /></>,
    medicines: <><rect x="5" y="12" width="14" height="7" rx="3.5" transform="rotate(-35 12 15.5)" {...p} /><path d="M9.5 10.5l4.5 6.5" {...p} /><circle cx="23" cy="23" r="5" {...p} /><path d="M19.5 26.5l7-7" {...p} /></>,
    mood: <><path d="M16 27S5 20.5 5 12.5A5.5 5.5 0 0 1 16 10a5.5 5.5 0 0 1 11 2.5C27 20.5 16 27 16 27z" {...p} /><path d="M12 16c1 1.5 2.4 2 4 2s3-.5 4-2" {...p} /></>,
    errands: <><path d="M7 11h18l-2 16H9z" {...p} /><path d="M12 11V8a4 4 0 0 1 8 0v3" {...p} /><path d="M12 18l3 3 5-6" {...p} /></>,
    care: <><circle cx="11" cy="7" r="3" {...p} /><path d="M11 10v8l-3 9M11 18l3 9M7 14h8" {...p} /><circle cx="22" cy="9" r="3" {...p} /><path d="M22 12v7l-2 8M22 19l2 8M15 15l7-1" {...p} /></>,
  };
  return <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">{body[k]}</svg>;
}

export default function LifeStep({ a, update, next }: { a: Audit; update: Up; next: () => void }) {
  const life = lifeOf(a);
  const [open, setOpen] = useState<string | null>(() => AREAS.find((d) => !answered(d, life.areas[d.key]))?.key ?? null);
  const done = AREAS.filter((d) => answered(d, life.areas[d.key]) > 0).length;

  const edit = (key: string, fn: (x: LifeArea) => void, delay?: number) =>
    update((d) => {
      if (!d.life) d.life = emptyLife();
      d.life = lifeOf(d);
      fn(d.life.areas[key]);
    }, delay);

  function goNext(def: AreaDef) {
    const i = AREAS.findIndex((x) => x.key === def.key);
    const after = AREAS.slice(i + 1).find((x) => !answered(x, life.areas[x.key])) || AREAS[i + 1];
    setOpen(after ? after.key : null);
    setTimeout(() => document.getElementById("need-" + (after ? after.key : def.key))?.scrollIntoView({ behavior: "smooth", block: "start" }), 40);
  }

  return (
    <section className="stack lg">
      <div className="guide">
        <b>Sit down with the parent and the family.</b> Ask these in your own words and in their language. It takes about 10 minutes. Tap Yes or No; skip anything they don't want to answer.
      </div>
      <div className="row"><b>{done} of {AREAS.length} topics done</b><div className="bar grow" style={{ maxWidth: 320 }}><i style={{ width: (done / AREAS.length) * 100 + "%" }} /></div></div>

      <div className="needs">
        {AREAS.map((def) => {
          const ans = life.areas[def.key];
          const r = readArea(def, ans);
          const isOpen = open === def.key;
          return (
            <article key={def.key} id={"need-" + def.key} className={"need" + (isOpen ? " open" : "")} data-level={r.level || "none"}>
              <button type="button" className="need-head" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : def.key)}>
                <span className="need-ic"><NeedIcon k={def.key} /></span>
                <span className="grow"><b>{def.label}</b><span className="small muted">{r.level ? `${answered(def, ans)} of ${def.questions.length} answered` : `${def.questions.length} questions`}</span></span>
                {r.level && <span className={"pill lv-" + r.level}>{LEVEL_LABEL[r.level]}</span>}
                <span className="chev" aria-hidden="true">{isOpen ? "–" : "+"}</span>
              </button>

              {isOpen && (
                <div className="need-body stack">
                  <p className="muted small">{def.intro}</p>
                  {def.key === "mood" && (
                    <div className="guide warn small">
                      <b>If the parent says they don't want to live, or talks of harming themselves:</b> stay with them, tell the family now, tick the box below, and call your ParentsEase lead today. Tele-MANAS (free, 24 hours): <a href="tel:14416">14416</a>. In an emergency call <a href="tel:112">112</a>.
                    </div>
                  )}

                  {def.who && (
                    <div className="f"><span>{def.who.q}</span>
                      <div className="seg sm" role="group">
                        {def.who.options.map((o) => (
                          <button key={o} type="button" aria-pressed={ans.who === o} onClick={() => edit(def.key, (x) => (x.who = x.who === o ? "" : o), 0)}>{o}</button>
                        ))}
                      </div>
                    </div>
                  )}

                  <ol className="qs">
                    {def.questions.map((q) => {
                      const v = ans.answers[q.id];
                      return (
                        <li key={q.id} className={q.kind === "scale" ? "q scale" : "q"}>
                          <span className="qt">{q.q}</span>
                          {q.kind === "yn" ? (
                            <div className="yn" role="group" id={`q-${def.key}-${q.id}`}>
                              <button type="button" aria-pressed={v === true} onClick={() => edit(def.key, (x) => (x.answers[q.id] = v === true ? null : true), 0)}>Yes</button>
                              <button type="button" aria-pressed={v === false} onClick={() => edit(def.key, (x) => (x.answers[q.id] = v === false ? null : false), 0)}>No</button>
                            </div>
                          ) : (
                            <div className="seg sm" role="group" id={`q-${def.key}-${q.id}`}>
                              {q.options.map((o) => (
                                <button key={o.label} type="button" aria-pressed={v === o.value} onClick={() => edit(def.key, (x) => (x.answers[q.id] = v === o.value ? null : o.value), 0)}>{o.label}</button>
                              ))}
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ol>

                  {def.key === "mood" && (
                    <label className={"consent" + (life.urgent ? " urgent" : "")} style={{ padding: 14 }}>
                      <input type="checkbox" checked={life.urgent} onChange={(e) => update((d) => { d.life = lifeOf(d); d.life.urgent = e.target.checked; }, 0)} />
                      <span><b>The parent spoke of not wanting to live or of harming themselves.</b> This alerts the OT and the ParentsEase admin. It is not shown in the family report.</span>
                    </label>
                  )}

                  <div className="offer stack">
                    <div className="f"><span>Would the family like ParentsEase help with this?</span>
                      <div className="seg sm" role="group" id={`interest-${def.key}`}>
                        {([["now", "Yes, now"], ["later", "Maybe later"], ["no", "Not needed"]] as const).map(([v, l]) => (
                          <button key={v} type="button" aria-pressed={ans.interest === v} onClick={() => edit(def.key, (x) => (x.interest = x.interest === v ? "" : v), 0)}>{l}</button>
                        ))}
                      </div>
                    </div>
                    {(ans.interest === "now" || ans.interest === "later") && (
                      <label className="f" style={{ maxWidth: 320 }}>What would they pay? (₹ a month, if they said)
                        <input type="number" inputMode="numeric" min={0} step={100} id={`pay-${def.key}`} value={ans.pay ?? ""} onChange={(e) => edit(def.key, (x) => (x.pay = e.target.value === "" ? null : Math.max(0, Number(e.target.value))))} placeholder="e.g. 3000" />
                      </label>
                    )}
                  </div>

                  <VoiceField id={`notes-${def.key}`} label="Anything else they said" rows={2} value={ans.notes} onChange={(v) => edit(def.key, (x) => (x.notes = v))} placeholder="Tap Speak and say it in their words" />
                  <div className="row" style={{ justifyContent: "flex-end" }}>
                    <button type="button" className="btn" onClick={() => goNext(def)}>Done with this topic</button>
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>

      <div className="actionbar"><div className="wrap row">
        <span className="muted small grow">{done < AREAS.length ? "You can send without every topic, but each one helps the family." : "All topics are done."}</span>
        <button className="btn primary big" onClick={next}>Next: send</button>
      </div></div>
    </section>
  );
}
