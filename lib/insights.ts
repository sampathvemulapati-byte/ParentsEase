import { getCatalog, listAudits } from "./audits";
import { getTeam, listBookingsWithStatus } from "./bookings";
import { storageBytes } from "./store";
import { recommend, visibleFindings } from "./domain";
import { AREAS, lifeOf, readLife } from "./needs";
import { addDays, mondayOf, todayIST } from "./schedule";
import { usdToInr } from "./usage";
import type { Audit, Severity } from "./types";

const istDate = (iso: string) => new Date(new Date(iso).getTime() + 330 * 60000).toISOString().slice(0, 10);

export async function getInsights() {
  const [audits, bookings, team, cat, bytes] = await Promise.all([listAudits(), listBookingsWithStatus(), getTeam(), getCatalog(), storageBytes().catch(() => 0)]);
  const rate = usdToInr();
  const today = todayIST();
  const month = today.slice(0, 7);
  const byAudit = new Map(bookings.filter((b) => b.auditId).map((b) => [b.auditId!, b]));

  // audits
  const status = { draft: 0, review: 0, approved: 0 } as Record<Audit["status"], number>;
  for (const a of audits) status[a.status]++;
  const thisMonth = audits.filter((a) => a.visitDate.slice(0, 7) === month).length;
  const turn = audits.filter((a) => a.review.approvedAt).map((a) => (new Date(a.review.approvedAt!).getTime() - new Date(a.createdAt).getTime()) / 864e5);
  const avgTurnDays = turn.length ? turn.reduce((s, x) => s + x, 0) / turn.length : null;
  const risk: Record<Severity, number> = { high: 0, medium: 0, low: 0 };
  for (const a of audits) if (a.summary) risk[a.summary.overall]++;

  // last 10 weeks, by visit date
  const w0 = mondayOf(today);
  const weeks = Array.from({ length: 10 }, (_, i) => addDays(w0, -7 * (9 - i))).map((start) => {
    const end = addDays(start, 7);
    return {
      start,
      audits: audits.filter((a) => a.visitDate >= start && a.visitDate < end).length,
      booked: bookings.filter((b) => b.status !== "cancelled" && b.date >= start && b.date < end).length,
    };
  });

  // AI cost
  const tracked = audits.filter((a) => a.aiUsage && a.aiUsage.calls > 0);
  const aiUsd = tracked.reduce((s, a) => s + a.aiUsage!.usd, 0);
  const aiMonthUsd = tracked.filter((a) => istDate(a.aiUsage!.lastAt).slice(0, 7) === month).reduce((s, a) => s + a.aiUsage!.usd, 0);

  // bookings and money
  const live = bookings.filter((b) => b.status !== "cancelled");
  const upcoming = live.filter((b) => b.date >= today && b.status !== "no_show");
  const booked = live.reduce((s, b) => s + (b.price || 0), 0);
  const paid = live.filter((b) => b.payment === "paid").reduce((s, b) => s + (b.price || 0), 0);
  const pending = live.filter((b) => b.payment === "pending").reduce((s, b) => s + (b.price || 0), 0);
  const sources = Object.entries(live.reduce((m, b) => ((m[b.source || "Not recorded"] = (m[b.source || "Not recorded"] || 0) + 1), m), {} as Record<string, number>)).sort((x, y) => y[1] - x[1]);

  // people
  const people = team.filter((m) => m.role === "field").map((m) => {
    const mine = live.filter((b) => b.assigneeId === m.id);
    return {
      name: m.name,
      active: m.active,
      upcoming: mine.filter((b) => b.date >= today && b.status !== "no_show" && b.status !== "report_sent" && b.status !== "with_ot").length,
      done: mine.filter((b) => b.status === "with_ot" || b.status === "report_sent").length,
      noShows: mine.filter((b) => b.status === "no_show").length,
    };
  });

  // daily-life demand
  const reads = audits.map((a) => ({ a, r: readLife(a) }));
  const demand = AREAS.map((def) => {
    const rows = reads.map((x) => x.r.find((r) => r.def.key === def.key)!).filter((r) => r.level);
    const pays = rows.filter((r) => (r.ans.interest === "now" || r.ans.interest === "later") && r.ans.pay != null).map((r) => r.ans.pay!);
    return {
      key: def.key,
      label: def.short,
      asked: rows.length,
      need: rows.filter((r) => r.level === "watch" || r.level === "help").length,
      help: rows.filter((r) => r.level === "help").length,
      now: rows.filter((r) => r.ans.interest === "now").length,
      later: rows.filter((r) => r.ans.interest === "later").length,
      avgPay: pays.length ? pays.reduce((s, x) => s + x, 0) / pays.length : null,
      monthlyNow: rows.filter((r) => r.ans.interest === "now").reduce((s, r) => s + (r.ans.pay || 0), 0),
    };
  });
  const urgent = audits.filter((a) => lifeOf(a).urgent).map((a) => ({ id: a.id, name: a.elder.name, date: a.visitDate }));

  // products the findings call for
  const prodCount = new Map<string, number>();
  let productValue = 0;
  let pricedHomes = 0;
  for (const a of audits) {
    const rec = recommend(a, cat);
    for (const id of rec.needed) prodCount.set(id, (prodCount.get(id) || 0) + 1);
    const prices = [...rec.kits.map((k) => k.price), ...rec.extras.map((id) => cat.products.find((p) => p.id === id)?.price ?? null)];
    if (prices.length && prices.every((p) => p != null)) { productValue += prices.reduce((s: number, p) => s + (p as number), 0); pricedHomes++; }
  }
  const products = [...prodCount.entries()].map(([id, n]) => ({ name: cat.products.find((p) => p.id === id)?.name || id, n })).sort((x, y) => y.n - x.n).slice(0, 10);

  const rows = audits
    .map((a) => {
      const b = byAudit.get(a.id);
      return {
        id: a.id,
        date: a.visitDate,
        elder: a.elder.name || "Unnamed",
        area: a.home.area,
        auditor: a.auditor,
        status: a.status,
        risk: a.summary?.overall || null,
        hazards: visibleFindings(a).length,
        needs: readLife(a).filter((r) => r.level === "help").map((r) => r.def.short),
        aiInr: a.aiUsage ? a.aiUsage.usd * rate : null,
        pkg: b?.pkg || "",
        price: b?.price ?? null,
        payment: b?.payment || "",
        source: b?.source || "",
      };
    })
    .sort((x, y) => y.date.localeCompare(x.date));

  return {
    rate,
    audits: { total: audits.length, status, thisMonth, avgTurnDays, risk },
    weeks,
    ai: { trackedAudits: tracked.length, inr: aiUsd * rate, monthInr: aiMonthUsd * rate, perAuditInr: tracked.length ? (aiUsd * rate) / tracked.length : null },
    storageMB: bytes / 1048576,
    bookings: { total: live.length, upcoming: upcoming.length, unassigned: upcoming.filter((b) => !b.assigneeId).length, noShows: live.filter((b) => b.status === "no_show").length, cancelled: bookings.length - live.length, booked, paid, pending, sources },
    people,
    demand,
    urgent,
    products,
    productValue,
    pricedHomes,
    rows,
  };
}

export type Insights = Awaited<ReturnType<typeof getInsights>>;
