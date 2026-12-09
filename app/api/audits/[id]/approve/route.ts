import { getAudit, saveAudit } from "@/lib/audits";
import { fail, json, requireRole } from "@/lib/http";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

export async function POST(req: Request, ctx: Ctx) {
  const { res } = await requireRole("ot");
  if (res) return res;
  const a = await getAudit((await ctx.params).id);
  if (!a) return fail("Audit not found.", 404);
  const body = await req.json().catch(() => ({}));
  if (body.action === "reopen") {
    a.status = "review";
    a.review.approvedAt = undefined;
  } else {
    const r = body.review || {};
    if (!String(r.otName || "").trim()) return fail("Add the OT's name before signing off.");
    if (!a.summary) return fail("Generate the summary first.");
    a.review = {
      otName: String(r.otName).slice(0, 80),
      otQualification: String(r.otQualification || "").slice(0, 80),
      otRegistration: String(r.otRegistration || "").slice(0, 60),
      notes: String(r.notes || "").slice(0, 2000),
      approvedAt: new Date().toISOString(),
    };
    a.status = "approved";
  }
  await saveAudit(a);
  return json({ audit: a });
}
