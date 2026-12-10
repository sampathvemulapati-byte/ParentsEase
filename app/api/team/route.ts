import { getTeam, saveTeam } from "@/lib/bookings";
import { fail, json, requireRole } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function GET() {
  const { res } = await requireRole();
  if (res) return res;
  return json({ team: await getTeam() });
}

export async function PUT(req: Request) {
  const { res } = await requireRole("admin");
  if (res) return res;
  const body = await req.json().catch(() => null);
  if (!body || !Array.isArray(body.team)) return fail("Nothing to save.");
  return json({ team: await saveTeam(body.team) });
}
