import { getAudit, getCatalog, getLessons, saveAudit } from "@/lib/audits";
import { analyseRoom } from "@/lib/ai";
import { addUsage } from "@/lib/usage";
import { fail, json, requireRole } from "@/lib/http";
import { canOT } from "@/lib/roles";

export const dynamic = "force-dynamic";
export const maxDuration = 60;
type Ctx = { params: Promise<{ id: string }> };

export async function POST(req: Request, ctx: Ctx) {
  const { role, res } = await requireRole();
  if (res) return res;
  const id = (await ctx.params).id;
  const { roomKey } = await req.json().catch(() => ({}));
  const a = await getAudit(id);
  if (!a) return fail("Audit not found.", 404);
  if (a.status === "approved" && !canOT(role)) return fail("Already signed off.", 409);
  const room = a.rooms.find((r) => r.key === roomKey);
  if (!room) return fail("Room not found.", 404);
  try {
    const out = await analyseRoom(a, room, await getCatalog(), await getLessons());
    // re-read in case the expert saved notes meanwhile, then write only this room's results
    const fresh = (await getAudit(id)) || a;
    const r = fresh.rooms.find((x) => x.key === roomKey) || room;
    r.findings = out.findings;
    r.goodPoints = out.goodPoints;
    r.aiNote = out.aiNote;
    r.freeTips = out.freeTips || [];
    r.analysedAt = new Date().toISOString();
    addUsage(fresh, out.usage);
    await saveAudit(fresh);
    return json({ room: r });
  } catch (e: any) {
    const msg = e?.status === 401 ? "The Anthropic API key is not valid." : e?.status === 429 ? "The AI is busy or out of credit. Try again in a minute." : e?.message || "Analysis failed.";
    return fail(msg, 502);
  }
}
