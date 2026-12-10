import { cleanBooking, getBooking, removeBooking, saveBooking } from "@/lib/bookings";
import { fail, json, requireRole } from "@/lib/http";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

export async function PUT(req: Request, ctx: Ctx) {
  const { role, res } = await requireRole();
  if (res) return res;
  const cur = await getBooking((await ctx.params).id);
  if (!cur) return fail("Booking not found.", 404);
  const body = await req.json().catch(() => null);
  if (!body) return fail("Nothing to save.");
  // The field team can only mark that the family was not at home.
  if (role === "field" || role === "ot") {
    cur.noShow = !!body.noShow;
    return json({ booking: await saveBooking(cur) });
  }
  const b = cleanBooking(body, cur);
  return json({ booking: await saveBooking(b) });
}

export async function DELETE(_: Request, ctx: Ctx) {
  const { res } = await requireRole("admin");
  if (res) return res;
  await removeBooking((await ctx.params).id);
  return json({ ok: true });
}
