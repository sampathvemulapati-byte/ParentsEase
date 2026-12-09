import { getLessons, saveLessons } from "@/lib/audits";
import { newId } from "@/lib/auth";
import { fail, json, requireRole } from "@/lib/http";
import type { Lesson } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  const { res } = await requireRole("ot");
  if (res) return res;
  return json({ lessons: await getLessons() });
}

// body: { action: "toggle"|"delete", id } or { action: "add", text, roomKey }
export async function POST(req: Request) {
  const { res } = await requireRole("ot");
  if (res) return res;
  const b = await req.json().catch(() => ({}));
  let list = await getLessons();
  if (b.action === "toggle") list = list.map((l) => (l.id === b.id ? { ...l, active: !l.active } : l));
  else if (b.action === "delete") list = list.filter((l) => l.id !== b.id);
  else if (b.action === "add") {
    const text = String(b.text || "").trim().slice(0, 400);
    if (!text) return fail("Write the lesson first.");
    const l: Lesson = { id: newId(10), roomKey: b.roomKey ? String(b.roomKey).slice(0, 40) : null, text: `OT guidance: ${text}`, kind: "note", auditId: "manual", createdAt: new Date().toISOString(), active: true };
    list.push(l);
  } else return fail("Unknown action.");
  await saveLessons(list);
  return json({ lessons: list });
}
