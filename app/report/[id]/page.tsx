import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getAudit, getCatalog } from "@/lib/audits";
import { getRole } from "@/lib/auth";
import { readMobility, recommend, SEV_LABEL, SEV_ORDER, inr } from "@/lib/domain";
import Wordmark from "@/components/Wordmark";
import Shot from "@/components/Shot";
import PrintButton from "@/components/PrintButton";
import { readLife, servicesFor, shownInReport, SERVICES } from "@/lib/needs";
import { NeedIcon } from "@/components/LifeStep";
import "./report.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Home Safety Report · ParentsEase", robots: { index: false, follow: false } };

const RISK_WORDS = {
  high: "High fall risk. Act on the first items this week.",
  medium: "Medium fall risk. Fix the marked items soon.",
  low: "Low fall risk. A few improvements will help.",
};

export default async function Report({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ k?: string }> }) {
  const { id } = await params;
  const { k } = await searchParams;
  const a = await getAudit(id);
  if (!a) notFound();
  const role = await getRole();
  const viaLink = !!k && k === a.reportKey && a.status === "approved";
  if (!viaLink && !role) notFound();
  const key = viaLink ? k : undefined;
  const src = (p: string) => `/api/file?p=${encodeURIComponent(p)}${key ? `&k=${encodeURIComponent(key)}` : ""}`;
  const cat = await getCatalog();
  const rec = recommend(a, cat);
  const mob = readMobility(a);
  const rooms = a.rooms
    .map((r) => ({ r, fs: r.findings.filter((f) => !f.hidden).sort((x, y) => SEV_ORDER[x.severity] - SEV_ORDER[y.severity]) }))
    .filter((x) => !x.r.skipped && (x.fs.length || x.r.goodPoints.length));
  const all = rooms.flatMap((x) => x.fs);
  const count = (s: string) => all.filter((f) => f.severity === s).length;
  const overall = a.summary?.overall || "medium";
  const date = (d: string) => new Date(d.length === 10 ? d + "T00:00:00" : d).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
  const priced = [...rec.kits.map((k2) => k2.price), ...rec.extras.map((pid) => cat.products.find((p) => p.id === pid)?.price ?? null)];
  const life = readLife(a).filter(shownInReport);
  const svcPrice = (id: string) => cat.services?.find((x) => x.id === id)?.price ?? null;
  const total = priced.length && priced.every((p) => p != null) ? priced.reduce((s: number, p) => s + (p as number), 0) : null;

  return (
    <main className="rep">
      {a.status !== "approved" && <div className="draft">Draft. The OT has not signed this report yet, so do not share it with the family.</div>}
      <header className="rep-head">
        <div className="row" style={{ gap: 14, alignItems: "baseline" }}><Wordmark size={22} /><span className="muted">Home safety report</span></div>
        <div className="noprint"><PrintButton /></div>
      </header>

      <section className={"verdict v-" + overall}>
        <div>
          <p className="kicker">Home safety audit for</p>
          <h1>{a.elder.name}</h1>
          <p className="meta">{[a.elder.age && `${a.elder.age} years`, a.home.area, `Visited ${date(a.visitDate)}`].filter(Boolean).join(" · ")}</p>
        </div>
        <div className="riskbox">
          <span className="risklabel">{SEV_LABEL[overall]}</span>
          <span>fall risk</span>
        </div>
      </section>

      <section className="rep-sec">
        <p className="lead">{a.summary?.headline || RISK_WORDS[overall]}</p>
        <div className="tally">
          <div><b className="t-high">{count("high")}</b><span>high priority</span></div>
          <div><b className="t-med">{count("medium")}</b><span>medium</span></div>
          <div><b className="t-low">{count("low")}</b><span>low</span></div>
          <div><b>{rooms.length}</b><span>rooms checked</span></div>
        </div>
      </section>

      {a.summary && a.summary.topActions.filter((x) => x.trim()).length > 0 && (
        <section className="rep-sec">
          <h2>What to do first</h2>
          <ol className="actions">{a.summary.topActions.filter((x) => x.trim()).map((t, i) => <li key={i}>{t}</li>)}</ol>
          {a.summary.needsInPersonOT && <p className="callout">We recommend an in-person visit by our occupational therapist{a.summary.inPersonReason ? `: ${a.summary.inPersonReason}` : "."}</p>}
        </section>
      )}

      {mob.length > 0 && (
        <section className="rep-sec">
          <h2>Balance and strength</h2>
          <div className="mob">
            {mob.map((m) => (
              <div key={m.label} className={"mobrow m-" + m.level}><b>{m.label}</b><span>{m.detail}</span></div>
            ))}
          </div>
        </section>
      )}

      {rooms.map(({ r, fs }) => (
        <section key={r.key} className="rep-sec room">
          <h2>{r.label}</h2>
          {fs.map((f, i) => {
            const m = r.media.find((x) => x.id === f.mediaId);
            return (
              <article key={f.id} className={"finding" + (m && f.overlay ? " withfix" : "")}>
                {m && (
                  <div className="pair">
                    <figure>
                      <Shot src={src(m.path)} alt={f.title} pins={f.pin ? [{ n: i + 1, x: f.pin.x, y: f.pin.y, sev: f.severity }] : []} />
                      {f.overlay && <figcaption>Now</figcaption>}
                    </figure>
                    {f.overlay && (
                      <figure>
                        <Shot src={src(m.path)} alt={`${f.title}, with the fix drawn in`} overlay={f.overlay} />
                        <figcaption className="after">With the ParentsEase fix (illustration)</figcaption>
                      </figure>
                    )}
                  </div>
                )}
                <div className="ftext">
                  <span className={"pill sev-" + f.severity}>{i + 1} · {SEV_LABEL[f.severity]} priority</span>
                  <h3>{f.title}</h3>
                  {f.why && <p><b>Why it matters.</b> {f.why}</p>}
                  {f.fix && <p><b>What to do.</b> {f.fix}</p>}
                  {f.productIds.length > 0 && (
                    <ul className="fixlist">
                      {f.productIds.map((pid) => cat.products.find((p) => p.id === pid)).filter(Boolean).map((p) => (
                        <li key={p!.id}><span>{p!.name}</span><b>{inr(p!.price)}</b></li>
                      ))}
                    </ul>
                  )}
                </div>
              </article>
            );
          })}
          {r.goodPoints.length > 0 && <p className="good"><b>Already good:</b> {r.goodPoints.join("; ")}.</p>}
        </section>
      ))}

      {(rec.kits.length > 0 || rec.extras.length > 0) && (
        <section className="rep-sec">
          <h2>Your ParentsEase safety plan</h2>
          <table className="price">
            <tbody>
              {rec.kits.map((k2) => (
                <tr key={k2.id}><td><b>{k2.name}</b><div className="muted small">{k2.productIds.map((pid) => cat.products.find((p) => p.id === pid)?.name).filter(Boolean).join(", ")}</div></td><td className="num">{inr(k2.price)}</td></tr>
              ))}
              {rec.extras.map((pid) => {
                const p = cat.products.find((x) => x.id === pid)!;
                return <tr key={pid}><td>{p.name}</td><td className="num">{inr(p.price)}</td></tr>;
              })}
              {total != null && <tr className="tot"><td>Total</td><td className="num">{inr(total)}</td></tr>}
            </tbody>
          </table>
          <p className="muted small">Installation by a ParentsEase-trained fitter. Prices include GST unless stated otherwise.</p>
        </section>
      )}

      {life.length > 0 && (
        <section className="rep-sec">
          <h2>Day-to-day life at home</h2>
          <p className="muted">From our conversation with you and your parent. ParentsEase can take these off your hands.</p>
          <div className="life">
            {life.map((r) => (
              <article key={r.def.key} className={"life-item lv-" + r.level}>
                <div className="life-ic"><NeedIcon k={r.def.key} size={30} /></div>
                <div>
                  <h3>{r.def.label}</h3>
                  <p>{r.level === "help" ? r.def.helpMeans : r.def.watchMeans}{r.noticed.length ? ` We noticed: ${r.noticed.join("; ").toLowerCase()}.` : ""}</p>
                  <ul className="svc">
                    {servicesFor(r).map((sid) => {
                      const sv = SERVICES.find((x) => x.id === sid)!;
                      const pr = svcPrice(sid);
                      return <li key={sid}><span><b>{sv.name}</b><span className="muted small"> · {sv.note}</span></span><span className="num">{pr != null ? `${inr(pr)} / ${sv.unit}` : "Ask us"}</span></li>;
                    })}
                  </ul>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {a.summary?.freeTips && a.summary.freeTips.filter((x) => x.trim()).length > 0 && (
        <section className="rep-sec">
          <h2>Things you can do today, at no cost</h2>
          <ul className="tips">{a.summary.freeTips.filter((x) => x.trim()).slice(0, 3).map((t, i) => <li key={i}>{t}</li>)}</ul>
        </section>
      )}

      <section className="rep-sec sign">
        <h2>Reviewed by</h2>
        {a.status === "approved" ? (
          <p><b>{a.review.otName}</b>{a.review.otQualification && `, ${a.review.otQualification}`}{a.review.otRegistration && ` · Reg. ${a.review.otRegistration}`}<br /><span className="muted">Occupational therapist · signed {date(a.review.approvedAt!)}</span></p>
        ) : <p className="muted">Waiting for OT sign-off.</p>}
        {a.review.notes && <p className="otnote">{a.review.notes}</p>}
        <p className="muted small">Field visit by {a.auditor || "ParentsEase"}. Photos were screened with AI assistance using the World Guidelines for Falls Prevention (2022), comprehensive geriatric assessment as used in India's National Programme for Health Care of the Elderly, home safety checklists (CDC STEADI, HOME FAST, HSSAT) and India's Harmonised Guidelines and Standards for Universal Accessibility (2021), then checked by the occupational therapist. Product drawings on photos are illustrations; the fitter confirms the exact position on site. This is a home safety screening, not a medical diagnosis. In an emergency call 112.</p>
      </section>
    </main>
  );
}
