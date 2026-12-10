import { getBooking, getTeam, saveBooking } from "@/lib/bookings";
import { getAudit, newAudit, saveAudit } from "@/lib/audits";
import { fail, json, requireRole } from "@/lib/http";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

// Open the audit for a booked visit, creating it with the booking's details the first time.
export async function POST(_: Request, ctx: Ctx) {
  const { res } = await requireRole();
  if (res) return res;
  const b = await getBooking((await ctx.params).id);
  if (!b) return fail("Booking not found.", 404);
  if (b.cancelled) return fail("This visit was cancelled.", 409);
  if (b.auditId && (await getAudit(b.auditId))) return json({ auditId: b.auditId });
  const who = (await getTeam()).find((m) => m.id === b.assigneeId);
  const a = newAudit({
    elder: { name: b.elderName, age: b.elderAge, sex: "", livesWith: "", conditions: "" },
    family: { name: b.familyName, phone: b.familyPhone, relation: b.relation },
    home: { area: b.area, type: "", floor: "" },
    auditor: who?.name || "",
    visitDate: b.date,
  });
  await saveAudit(a);
  b.auditId = a.id;
  b.noShow = false;
  await saveBooking(b);
  return json({ auditId: a.id });
}
