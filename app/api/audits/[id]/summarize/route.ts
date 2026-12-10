import { getAudit, saveAudit } from "@/lib/audits";
import { summarise } from "@/lib/ai";
import { addUsage } from "@/lib/usage";
import { fail, json, requireRole } from "@/lib/http";
import { canOT } from "@/lib/roles";

export const dynamic = "force-dynamic";
export const maxDuration = 60;
type Ctx = { params: Promise<{ id: string }> };

export async function POST(_: Request, ctx: Ctx) {
  const { role, res } = await requireRole();
  if (res) return res;
  const a = await getAudit((await ctx.params).id);
  if (!a) return fail("Audit not found.", 404);
  if (a.status === "approved" && !canOT(role)) return fail("Already signed off.", 409);
  const { usage, ...s } = await summarise(a);
  a.summary = { ...s, generatedAt: new Date().toISOString() };
  addUsage(a, usage);
  if (role === "field" && a.status === "draft") a.status = "review";
  await saveAudit(a);
  return json({ audit: a });
}
