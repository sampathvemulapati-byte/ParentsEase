import { listFolders, putJSON, readJSON, deletePrefix } from "./store";
import { emptyMobility, emptyRoom, ROOM_PRESETS, mergeCatalog } from "./domain";
import type { Audit, Catalog, Lesson } from "./types";
import { newId } from "./auth";

const auditPath = (id: string) => `audits/${id}/audit.json`;
const CATALOG = "settings/catalog.json";
const LESSONS = "settings/lessons.json";

export function validId(id: string) {
  return /^[a-z0-9]{6,20}$/.test(id);
}

export async function getAudit(id: string) {
  if (!validId(id)) return null;
  return readJSON<Audit>(auditPath(id));
}

export async function saveAudit(a: Audit) {
  a.updatedAt = new Date().toISOString();
  await putJSON(auditPath(a.id), a);
  return a;
}

export async function listAudits() {
  const ids = (await listFolders("audits/")).filter(validId);
  const all = await Promise.all(ids.map((id) => getAudit(id)));
  return all.filter(Boolean) as Audit[];
}

export async function removeAudit(id: string) {
  if (!validId(id)) return;
  await deletePrefix(`audits/${id}/`);
}

export function newAudit(partial: Partial<Audit>): Audit {
  const now = new Date();
  const local = new Date(now.getTime() + 330 * 60000).toISOString().slice(0, 10); // IST date
  return {
    id: newId(10),
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
    status: "draft",
    elder: { name: "", age: null, sex: "", livesWith: "", conditions: "", ...(partial.elder || {}) },
    family: { name: "", phone: "", relation: "", ...(partial.family || {}) },
    home: { area: "", type: "", floor: "", ...(partial.home || {}) },
    auditor: partial.auditor || "",
    visitDate: partial.visitDate || local,
    consent: !!partial.consent,
    mobility: emptyMobility(),
    rooms: ROOM_PRESETS.map((p) => emptyRoom(p.key)),
    summary: null,
    review: { otName: "", otQualification: "", otRegistration: "", notes: "" },
    reportKey: newId(16),
  };
}

export async function getCatalog(): Promise<Catalog> {
  return mergeCatalog(await readJSON<Catalog>(CATALOG));
}

export async function saveCatalog(c: Catalog) {
  c.updatedAt = new Date().toISOString();
  await putJSON(CATALOG, c);
  return c;
}

export async function getLessons(): Promise<Lesson[]> {
  return (await readJSON<Lesson[]>(LESSONS)) || [];
}

export async function saveLessons(list: Lesson[]) {
  await putJSON(LESSONS, list.slice(-500));
  return list;
}

// Turn the OT's corrections on a signed-off audit into lessons for future audits.
export function lessonsFromAudit(a: Audit): Lesson[] {
  const now = new Date().toISOString();
  const out: Lesson[] = [];
  const mk = (roomKey: string | null, kind: Lesson["kind"], text: string) =>
    out.push({ id: newId(10), roomKey, kind, text: text.slice(0, 400), auditId: a.id, createdAt: now, active: true });
  for (const r of a.rooms) {
    for (const f of r.findings) {
      if (f.source === "ai" && f.hidden) {
        mk(r.key, "removed", `The OT chose not to show the AI finding "${f.aiTitle || f.title}" in a ${r.label.toLowerCase()} to the family. Only flag this when it clearly matters for this person.`);
      } else if (f.source === "ai" && f.aiSeverity && f.aiSeverity !== f.severity && !f.hidden) {
        mk(r.key, "severity", `"${f.title}" in a ${r.label.toLowerCase()} was rated ${f.aiSeverity} by the AI; the OT changed it to ${f.severity}.`);
      } else if (f.source === "ot" && !f.hidden && f.title.trim() && f.title !== "New hazard") {
        mk(r.key, "added", `The AI missed this in a ${r.label.toLowerCase()}, so the OT added it: "${f.title}"${f.why ? ` (${f.why.slice(0, 160)})` : ""}. Look for it.`);
      }
    }
  }
  for (const x of a.review.rejected || []) {
    const label = a.rooms.find((r) => r.key === x.roomKey)?.label.toLowerCase() || "room";
    mk(x.roomKey, "removed", `The OT deleted the AI finding "${x.title}" in a ${label} as wrong or not a real hazard. Be more careful before flagging this.`);
  }
  for (const line of (a.review.lessonNote || "").split("\n").map((x) => x.trim()).filter(Boolean)) {
    mk(null, "note", `OT guidance: ${line}`);
  }
  return out;
}
