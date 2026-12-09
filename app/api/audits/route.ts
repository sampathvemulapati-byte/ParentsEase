import { listAudits, newAudit, saveAudit } from "@/lib/audits";
import { auditSummaryOf } from "@/lib/domain";
import { json, requireRole } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function GET() {
  const { res } = await requireRole();
  if (res) return res;
  const all = await listAudits();
  const list = all.map(auditSummaryOf).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return json({ audits: list });
}

export async function POST(req: Request) {
  const { res } = await requireRole();
  if (res) return res;
  const body = await req.json().catch(() => ({}));
  const a = newAudit({
    elder: { name: String(body.elderName || "").slice(0, 80), age: null, sex: "", livesWith: "", conditions: "" },
    home: { area: String(body.area || "").slice(0, 80), type: "", floor: "" },
    auditor: String(body.auditor || "").slice(0, 80),
  });
  await saveAudit(a);
  return json({ id: a.id });
}
