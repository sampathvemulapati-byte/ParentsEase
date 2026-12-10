import { getInsights } from "@/lib/insights";
import { requireRole } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function GET() {
  const { res } = await requireRole("admin");
  if (res) return res;
  const d = await getInsights();
  const head = ["Visit date", "Parent", "Area", "Field assistant", "Status", "Risk", "Hazards", "Needs help with", "AI cost (INR)", "Package", "Amount (INR)", "Payment", "Source", "Audit id"];
  const esc = (v: unknown) => { const s = v == null ? "" : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const lines = [head, ...d.rows.map((r) => [r.date, r.elder, r.area, r.auditor, r.status, r.risk || "", r.hazards, r.needs.join("; "), r.aiInr != null ? r.aiInr.toFixed(2) : "", r.pkg, r.price ?? "", r.payment, r.source, r.id])].map((l) => l.map(esc).join(","));
  return new Response("﻿" + lines.join("\r\n"), {
    headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="parentsease-audits-${new Date().toISOString().slice(0, 10)}.csv"` },
  });
}
