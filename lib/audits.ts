import { listFolders, putJSON, readJSON, deletePrefix } from "./store";
import { emptyMobility, emptyRoom, ROOM_PRESETS, mergeCatalog } from "./domain";
import type { Audit, Catalog } from "./types";
import { newId } from "./auth";

const auditPath = (id: string) => `audits/${id}/audit.json`;
const CATALOG = "settings/catalog.json";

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
