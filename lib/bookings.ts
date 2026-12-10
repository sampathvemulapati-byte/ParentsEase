import { listFolders, putJSON, readJSON, deletePrefix } from "./store";
import { getAudit, validId } from "./audits";
import { newId } from "./auth";
import { bookingStatus } from "./schedule";
import type { Booking, BookingStatus, TeamMember } from "./types";

const TEAM = "settings/team.json";
const path = (id: string) => `bookings/${id}/booking.json`;

export async function getTeam(): Promise<TeamMember[]> {
  return (await readJSON<TeamMember[]>(TEAM)) || [];
}

export async function saveTeam(list: TeamMember[]) {
  const clean = list.slice(0, 100).map((m) => ({
    id: /^[a-z0-9]{4,20}$/.test(m.id) ? m.id : newId(8),
    name: String(m.name || "").trim().slice(0, 60),
    phone: String(m.phone || "").replace(/[^0-9+ ]/g, "").slice(0, 20),
    role: (["field", "ot", "sales"].includes(m.role) ? m.role : "field") as TeamMember["role"],
    areas: String(m.areas || "").slice(0, 300),
    days: (Array.isArray(m.days) ? m.days : []).map(Number).filter((d) => d >= 0 && d <= 6),
    start: /^\d\d:\d\d$/.test(m.start) ? m.start : "09:00",
    end: /^\d\d:\d\d$/.test(m.end) ? m.end : "18:00",
    active: m.active !== false,
  })).filter((m) => m.name);
  await putJSON(TEAM, clean);
  return clean;
}

export async function getBooking(id: string) {
  if (!validId(id)) return null;
  return readJSON<Booking>(path(id));
}

export async function listBookings() {
  const ids = (await listFolders("bookings/")).filter(validId);
  return (await Promise.all(ids.map(getBooking))).filter(Boolean) as Booking[];
}

// Bookings with their live status, read from the linked audit.
export async function listBookingsWithStatus(): Promise<(Booking & { status: BookingStatus })[]> {
  const list = await listBookings();
  const audits = await Promise.all(list.map((b) => (b.auditId ? getAudit(b.auditId) : Promise.resolve(null))));
  return list.map((b, i) => ({ ...b, status: bookingStatus(b, audits[i]?.status) }))
    .sort((x, y) => (x.date + x.time).localeCompare(y.date + y.time));
}

export async function saveBooking(b: Booking) {
  b.updatedAt = new Date().toISOString();
  await putJSON(path(b.id), b);
  return b;
}

export async function removeBooking(id: string) {
  if (!validId(id)) return;
  await deletePrefix(`bookings/${id}/`);
}

const s = (v: any, n: number) => String(v ?? "").trim().slice(0, n);

export function cleanBooking(input: any, base?: Booking): Booking {
  const now = new Date().toISOString();
  const num = (v: any) => (v === "" || v == null || !isFinite(Number(v)) ? null : Math.max(0, Number(v)));
  return {
    id: base?.id || newId(10),
    createdAt: base?.createdAt || now,
    updatedAt: now,
    createdBy: base?.createdBy || s(input.createdBy, 60),
    elderName: s(input.elderName, 80),
    elderAge: num(input.elderAge),
    familyName: s(input.familyName, 80),
    familyPhone: s(input.familyPhone, 20).replace(/[^0-9+ ]/g, ""),
    relation: s(input.relation, 60),
    address: s(input.address, 300),
    area: s(input.area, 80),
    mapLink: /^https?:\/\//.test(s(input.mapLink, 400)) ? s(input.mapLink, 400) : "",
    date: /^\d{4}-\d\d-\d\d$/.test(input.date) ? input.date : base?.date || "",
    time: /^\d\d:\d\d$/.test(input.time) ? input.time : base?.time || "10:00",
    duration: Math.min(480, Math.max(30, Number(input.duration) || 120)),
    assigneeId: s(input.assigneeId, 20),
    pkg: s(input.pkg, 120),
    price: num(input.price),
    payment: (["paid", "pending", "free"].includes(input.payment) ? input.payment : "pending") as Booking["payment"],
    source: s(input.source, 60),
    notes: s(input.notes, 600),
    cancelled: !!input.cancelled,
    noShow: !!input.noShow,
    auditId: base?.auditId,
  };
}
