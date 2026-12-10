"use client";
import type { Audit } from "@/lib/types";
import { readLife, lifeOf, shownInReport, LEVEL_LABEL, INTEREST_LABEL } from "@/lib/needs";
import { NeedIcon } from "./LifeStep";

export default function LifeReview({ a, update }: { a: Audit; update: (fn: (d: Audit) => void, delay?: number) => void }) {
  const reads = readLife(a).filter((r) => r.level);
  const urgent = lifeOf(a).urgent;
  return (
    <section className="panel stack">
      <h2>Daily life</h2>
      {urgent && <div className="guide warn"><b>Same-day follow-up needed.</b> The field assistant noted that the parent spoke of not wanting to live or of harming themselves. Make sure the family and a doctor or counsellor are involved today. This is not shown in the family report.</div>}
      {reads.length === 0 && <p className="muted">The field assistant did not ask about daily life in this visit.</p>}
      {reads.map((r) => (
        <div key={r.def.key} className="card stack" style={{ gap: 8, opacity: r.level !== "ok" && !shownInReport(r) ? 0.6 : 1 }}>
          <div className="row">
            <span className="need-ic sm"><NeedIcon k={r.def.key} size={26} /></span>
            <b className="grow">{r.def.label}</b>
            <span className={"pill lv-" + r.level}>{LEVEL_LABEL[r.level!]}</span>
          </div>
          {r.noticed.length > 0 && <p className="small">{r.noticed.join(" · ")}</p>}
          {r.detail && <p className="small muted">{r.detail}</p>}
          <p className="small muted">{[r.ans.who && `Done by: ${r.ans.who}`, `Family: ${INTEREST_LABEL[r.ans.interest]}`, r.ans.pay != null && `Would pay ₹${r.ans.pay.toLocaleString("en-IN")} a month`].filter(Boolean).join(" · ")}</p>
          {r.ans.notes && <p className="small">“{r.ans.notes}”</p>}
          {r.level !== "ok" && (
            <label className="check small"><input type="checkbox" checked={shownInReport(r)} onChange={(e) => update((d) => { d.life = lifeOf(d); d.life.areas[r.def.key].hiddenInReport = !e.target.checked; }, 0)} /> Show in the family report, with the ParentsEase service</label>
          )}
        </div>
      ))}
    </section>
  );
}
