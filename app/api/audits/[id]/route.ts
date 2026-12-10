import { getAudit, removeAudit, saveAudit } from "@/lib/audits";
import { fail, json, requireRole } from "@/lib/http";
import type { Audit } from "@/lib/types";
import { canOT } from "@/lib/roles";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

export async function GET(_: Request, ctx: Ctx) {
  const { res } = await requireRole();
  if (res) return res;
  const a = await getAudit((await ctx.params).id);
  if (!a) return fail("Audit not found.", 404);
  return json({ audit: a });
}

export async function PUT(req: Request, ctx: Ctx) {
  const { role, res } = await requireRole();
  if (res) return res;
  const cur = await getAudit((await ctx.params).id);
  if (!cur) return fail("Audit not found.", 404);
  const body = (await req.json().catch(() => null)) as { audit?: Audit } | null;
  const next = body?.audit;
  if (!next || typeof next !== "object") return fail("Nothing to save.");
  if (role === "field" && cur.status === "approved") return fail("This report is already signed off by the OT. Ask the OT to reopen it.", 409);
  const merged: Audit = {
    ...cur,
    ...next,
    id: cur.id,
    createdAt: cur.createdAt,
    reportKey: cur.reportKey,
    aiUsage: cur.aiUsage, // only the server records AI usage
    review: canOT(role) ? { ...cur.review, ...(next.review || {}) } : cur.review,
    status: canOT(role) ? (["draft", "review", "approved"].includes(next.status) ? next.status : cur.status) : next.status === "review" ? "review" : cur.status === "review" ? "review" : "draft",
  };
  if (canOT(role) && merged.status !== "approved") merged.review.approvedAt = undefined;
  await saveAudit(merged);
  return json({ audit: merged });
}

export async function DELETE(_: Request, ctx: Ctx) {
  const { res } = await requireRole("ot");
  if (res) return res;
  await removeAudit((await ctx.params).id);
  return json({ ok: true });
}
