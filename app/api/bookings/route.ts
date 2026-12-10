import { cleanBooking, listBookingsWithStatus, saveBooking } from "@/lib/bookings";
import { fail, json, requireRole } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function GET() {
  const { res } = await requireRole();
  if (res) return res;
  return json({ bookings: await listBookingsWithStatus() });
}

export async function POST(req: Request) {
  const { res } = await requireRole("sales", "admin");
  if (res) return res;
  const body = await req.json().catch(() => null);
  if (!body) return fail("Nothing to save.");
  const b = cleanBooking(body);
  if (!b.elderName || !b.date) return fail("Add the parent's name and a date.");
  await saveBooking(b);
  return json({ booking: b });
}
