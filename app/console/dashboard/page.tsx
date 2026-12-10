import { redirect } from "next/navigation";
import Link from "next/link";
import { getRole } from "@/lib/auth";
import TopBar from "@/components/TopBar";
import { getInsights } from "@/lib/insights";
import { dateLabel } from "@/lib/schedule";
import { NeedIcon } from "@/components/LifeStep";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const rs = (n: number | null | undefined, digits = 0) => (n == null ? "–" : "₹" + n.toLocaleString("en-IN", { maximumFractionDigits: digits, minimumFractionDigits: digits }));
const STATUS = { draft: "In progress", review: "Waiting for OT", approved: "Signed off" } as const;

function Bars({ rows, unit = "", max }: { rows: { label: string; value: number; sub?: string; title?: string }[]; unit?: string; max?: number }) {
  const m = max ?? Math.max(1, ...rows.map((r) => r.value));
  return (
    <div className="hbars">
      {rows.map((r) => (
        <div key={r.label} className="hbar" title={r.title || `${r.label}: ${r.value}${unit}`}>
          <span className="lb">{r.label}</span>
          <span className="track">{r.value > 0 && <i style={{ width: `${(r.value / m) * 100}%` }} />}</span>
          <span className="vl">{r.value}{unit}{r.sub && <small> {r.sub}</small>}</span>
        </div>
      ))}
    </div>
  );
}

export default async function Dashboard() {
  const role = await getRole();
  if (!role) redirect("/login");
  if (role !== "admin") redirect("/");
  const d = await getInsights();
  const wMax = Math.max(1, ...d.weeks.map((w) => Math.max(w.audits, w.booked)));
  const asked = d.demand.some((x) => x.asked);

  return (
    <>
      <TopBar role={role} />
      <main className="wrap stack lg dash" style={{ paddingBlock: 28 }}>
        <div className="row">
          <div className="grow"><div className="eyebrow-q dark">Admin</div><h1>Dashboard</h1></div>
          <a className="btn" href="/api/insights/csv">Download all audits (CSV)</a>
        </div>

        {d.urgent.length > 0 && (
          <div className="guide warn"><b>Follow-up needed today.</b> {d.urgent.map((u, i) => <span key={u.id}>{i ? ", " : ""}<Link href={`/audit/${u.id}/review`}>{u.name}</Link> ({dateLabel(u.date)})</span>)}: the parent spoke of not wanting to live or of self-harm during the visit.</div>
        )}

        <section className="kpis">
          <div className="kpi"><b>{d.audits.total}</b><span>audits so far</span></div>
          <div className="kpi"><b>{d.audits.thisMonth}</b><span>this month</span></div>
          <div className="kpi" data-tone={d.audits.status.review ? "info" : undefined}><b>{d.audits.status.review}</b><span>waiting for OT</span></div>
          <div className="kpi"><b>{d.audits.status.approved}</b><span>reports signed</span></div>
          <div className="kpi"><b>{d.audits.avgTurnDays == null ? "–" : d.audits.avgTurnDays.toFixed(1)}</b><span>days, visit to report</span></div>
          <div className="kpi" data-tone={d.bookings.unassigned ? "warn" : undefined}><b>{d.bookings.upcoming}</b><span>upcoming visits{d.bookings.unassigned ? `, ${d.bookings.unassigned} unassigned` : ""}</span></div>
        </section>

        <div className="dash-grid">
          <section className="panel stack">
            <h2>Visits per week</h2>
            <div className="cols" role="img" aria-label="Audits done and visits booked per week, last 10 weeks">
              {d.weeks.map((w) => (
                <div key={w.start} className="col" title={`Week of ${dateLabel(w.start, { day: "numeric", month: "short" })}: ${w.audits} audits, ${w.booked} booked`}>
                  <div className="pair">
                    <i className="a" style={{ height: `${(w.audits / wMax) * 100}%` }} />
                    <i className="b" style={{ height: `${(w.booked / wMax) * 100}%` }} />
                  </div>
                  <span>{dateLabel(w.start, { day: "numeric", month: "short" })}</span>
                </div>
              ))}
            </div>
            <div className="legend small muted"><span><i className="a" /> audits done</span><span><i className="b" /> visits booked</span></div>
          </section>

          <section className="panel stack">
            <h2>Money</h2>
            <dl className="money">
              <div><dt>Booked by sales</dt><dd>{rs(d.bookings.booked)}</dd></div>
              <div><dt>Collected</dt><dd>{rs(d.bookings.paid)}</dd></div>
              <div><dt>Still to collect</dt><dd className={d.bookings.pending ? "warn" : ""}>{rs(d.bookings.pending)}</dd></div>
              <div><dt>Products the audits call for</dt><dd>{d.pricedHomes ? rs(d.productValue) : "Set prices"}<small>{d.pricedHomes ? ` across ${d.pricedHomes} homes` : ""}</small></dd></div>
            </dl>
            <p className="small muted">{d.bookings.noShows} family-not-home, {d.bookings.cancelled} cancelled.</p>
          </section>

          <section className="panel stack">
            <h2>Running costs</h2>
            <dl className="money">
              <div><dt>AI, all time</dt><dd>{rs(d.ai.inr)}</dd></div>
              <div><dt>AI, this month</dt><dd>{rs(d.ai.monthInr)}</dd></div>
              <div><dt>AI per audit</dt><dd>{rs(d.ai.perAuditInr)}</dd></div>
              <div><dt>Photo and video storage</dt><dd>{d.storageMB < 1024 ? `${d.storageMB.toFixed(0)} MB` : `${(d.storageMB / 1024).toFixed(2)} GB`}</dd></div>
              <div><dt>Hosting (Vercel)</dt><dd>₹0<small> on Hobby; about $20 a month on Pro</small></dd></div>
            </dl>
            <p className="small muted">AI cost is worked out from the tokens each analysis uses, at Claude Sonnet 5.5 list prices and ₹{d.rate} to the dollar. It counts audits analysed from 10 Dec 2026 ({d.ai.trackedAudits} so far). Your exact bill is at console.anthropic.com under Usage. Vercel Blob storage is free up to 1 GB on Hobby.</p>
          </section>

          <section className="panel stack">
            <h2>Fall risk found</h2>
            <Bars rows={[{ label: "High", value: d.audits.risk.high }, { label: "Medium", value: d.audits.risk.medium }, { label: "Low", value: d.audits.risk.low }]} />
            <h2 style={{ marginTop: 8 }}>Where families came from</h2>
            {d.bookings.sources.length ? <Bars rows={d.bookings.sources.slice(0, 6).map(([label, value]) => ({ label, value }))} /> : <p className="muted small">Shows once sales start recording bookings.</p>}
          </section>
        </div>

        <section className="panel stack">
          <div className="row"><h2 className="grow">What families need beyond safety</h2><span className="muted small">From the Daily life step of each visit</span></div>
          {!asked ? <p className="muted">This fills in as field assistants complete the Daily life step. It shows which services to add next, and what families say they would pay.</p> : (
            <div className="table-wrap">
              <table className="dt">
                <thead><tr><th>Area</th><th className="n">Asked</th><th>Homes with a need</th><th className="n">Want it now</th><th className="n">Maybe later</th><th className="n">Avg. would pay</th><th className="n">Monthly, if all "now" sign up</th></tr></thead>
                <tbody>
                  {[...d.demand].sort((x, y) => y.need - x.need).map((x) => (
                    <tr key={x.key}>
                      <td><span className="row" style={{ gap: 8, flexWrap: "nowrap" }}><span className="dic"><NeedIcon k={x.key} size={20} /></span>{x.label}</span></td>
                      <td className="n">{x.asked}</td>
                      <td className="bar-cell"><span className="mini" title={`${x.need} of ${x.asked} homes, ${x.help} need help`}><i style={{ width: x.asked ? `${(x.need / x.asked) * 100}%` : 0 }} /><b style={{ width: x.asked ? `${(x.help / x.asked) * 100}%` : 0 }} /></span> {x.need}{x.help ? <small className="muted"> ({x.help} need help)</small> : null}</td>
                      <td className="n">{x.now}</td>
                      <td className="n">{x.later}</td>
                      <td className="n">{x.avgPay == null ? "–" : rs(x.avgPay)}</td>
                      <td className="n">{x.monthlyNow ? rs(x.monthlyNow) : "–"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <div className="dash-grid">
          <section className="panel stack">
            <h2>Products most needed</h2>
            {d.products.length ? <Bars rows={d.products.map((p) => ({ label: p.name, value: p.n, title: `${p.name}: needed in ${p.n} homes` }))} unit="" /> : <p className="muted small">Shows once audits are analysed.</p>}
          </section>
          <section className="panel stack">
            <h2>Field team</h2>
            {d.people.length ? (
              <table className="dt">
                <thead><tr><th>Name</th><th className="n">Upcoming</th><th className="n">Done</th><th className="n">Not home</th></tr></thead>
                <tbody>{d.people.map((p) => <tr key={p.name} style={{ opacity: p.active ? 1 : 0.5 }}><td>{p.name}</td><td className="n">{p.upcoming}</td><td className="n">{p.done}</td><td className="n">{p.noShows}</td></tr>)}</tbody>
              </table>
            ) : <p className="muted small">Add people in <Link href="/console/team">Team</Link>.</p>}
          </section>
        </div>

        <section className="panel stack">
          <h2>Every audit</h2>
          {d.rows.length === 0 ? <p className="muted">No audits yet.</p> : (
            <div className="table-wrap">
              <table className="dt">
                <thead><tr><th>Date</th><th>Parent</th><th>Area</th><th>By</th><th>Status</th><th>Risk</th><th className="n">Hazards</th><th>Needs help with</th><th className="n">AI cost</th><th className="n">Sold</th></tr></thead>
                <tbody>
                  {d.rows.map((r) => (
                    <tr key={r.id}>
                      <td className="nowrap">{dateLabel(r.date, { day: "numeric", month: "short" })}</td>
                      <td><Link href={`/audit/${r.id}/review`}>{r.elder}</Link></td>
                      <td>{r.area}</td>
                      <td>{r.auditor}</td>
                      <td><span className={"pill st-" + r.status}>{STATUS[r.status]}</span></td>
                      <td>{r.risk ? <span className={"pill sev-" + r.risk}>{r.risk[0].toUpperCase() + r.risk.slice(1)}</span> : "–"}</td>
                      <td className="n">{r.hazards}</td>
                      <td className="small">{r.needs.join(", ") || "–"}</td>
                      <td className="n">{r.aiInr == null ? "–" : rs(r.aiInr, 2)}</td>
                      <td className="n">{r.price != null ? <>{rs(r.price)} <small className="muted">{r.payment}</small></> : "–"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </>
  );
}
