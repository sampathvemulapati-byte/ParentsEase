import { getAudit, getLessons, lessonsFromAudit, saveAudit, saveLessons } from "@/lib/audits";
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
      lessonNote: String(r.lessonNote || "").slice(0, 2000),
      rejected: (Array.isArray(r.rejected) ? r.rejected : []).slice(-100).map((x: any) => ({ roomKey: String(x?.roomKey || "").slice(0, 40), title: String(x?.title || "").slice(0, 140) })).filter((x: any) => x.roomKey && x.title),
      approvedAt: new Date().toISOString(),
    };
    a.status = "approved";
  }
  await saveAudit(a);
  if (a.status === "approved") {
    // learn from the OT's corrections; replace any lessons from an earlier sign-off of this audit
    const all = (await getLessons()).filter((l) => l.auditId !== a.id);
    await saveLessons([...all, ...lessonsFromAudit(a)]);
  }
  return json({ audit: a });
}
