// Planning logic for home-audit bookings. Pure functions: used by the server and the browser.
import type { AuditStatus, Booking, BookingStatus, TeamMember } from "./types";

export const TRAVEL_MIN = 45; // gap kept between two visits for travel in Bengaluru traffic
export const DAY_START = 8; // first slot shown, 8 am
export const DAY_END = 20; // last slot ends by 8 pm

export const STATUS_LABEL: Record<BookingStatus, string> = {
  booked: "Needs a person",
  assigned: "Scheduled",
  in_progress: "Visit in progress",
  with_ot: "With the OT",
  report_sent: "Report ready",
  cancelled: "Cancelled",
  no_show: "Family not home",
};

export function bookingStatus(b: Booking, auditStatus?: AuditStatus | null): BookingStatus {
  if (b.cancelled) return "cancelled";
  if (b.noShow) return "no_show";
  if (auditStatus === "approved") return "report_sent";
  if (auditStatus === "review") return "with_ot";
  if (auditStatus === "draft" || b.auditId) return "in_progress";
  return b.assigneeId ? "assigned" : "booked";
}

export const toMin = (t: string) => {
  const [h, m] = (t || "0:0").split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
};
export const fromMin = (n: number) => `${String(Math.floor(n / 60)).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`;

export function timeLabel(t: string) {
  const n = toMin(t);
  const h = Math.floor(n / 60);
  const m = n % 60;
  const ap = h >= 12 ? "pm" : "am";
  const h12 = h % 12 || 12;
  return m ? `${h12}:${String(m).padStart(2, "0")} ${ap}` : `${h12} ${ap}`;
}

export function dateLabel(d: string, opts: Intl.DateTimeFormatOptions = { weekday: "short", day: "numeric", month: "short" }) {
  return new Date(d + "T00:00:00").toLocaleDateString("en-IN", opts);
}

// Today's date in India, as YYYY-MM-DD.
export function todayIST(offsetDays = 0) {
  return new Date(Date.now() + 330 * 60000 + offsetDays * 864e5).toISOString().slice(0, 10);
}
export function addDays(d: string, n: number) {
  return new Date(new Date(d + "T00:00:00Z").getTime() + n * 864e5).toISOString().slice(0, 10);
}
export function weekday(d: string) {
  return new Date(d + "T00:00:00Z").getUTCDay();
}
export function mondayOf(d: string) {
  const w = weekday(d);
  return addDays(d, w === 0 ? -6 : 1 - w);
}

const live = (b: Booking) => !b.cancelled && !b.noShow;

// Does this person already have a visit that overlaps (with travel time) on that date?
export function clashes(all: Booking[], memberId: string, date: string, time: string, duration: number, ignoreId?: string) {
  const s = toMin(time) - TRAVEL_MIN;
  const e = toMin(time) + duration + TRAVEL_MIN;
  return all.filter((b) => b.id !== ignoreId && live(b) && b.assigneeId === memberId && b.date === date && toMin(b.time) < e && toMin(b.time) + b.duration > s);
}

const norm = (x: string) => x.toLowerCase().replace(/[^a-z0-9]/g, "");
export function coversArea(m: TeamMember, area: string) {
  const a = norm(area);
  if (!a) return false;
  return m.areas.split(",").map(norm).filter(Boolean).some((x) => x.includes(a) || a.includes(x));
}

export interface Suggestion {
  member: TeamMember;
  ok: boolean; // free and working at that time
  score: number;
  reasons: string[];
}

// Rank the field team for one visit: free first, then same area, then lightest day.
export function suggest(team: TeamMember[], all: Booking[], b: Pick<Booking, "id" | "date" | "time" | "duration" | "area">): Suggestion[] {
  const wd = weekday(b.date);
  return team
    .filter((m) => m.active && m.role === "field")
    .map((m) => {
      const reasons: string[] = [];
      let ok = true;
      let score = 0;
      if (!m.days.includes(wd)) { ok = false; reasons.push("Not working that day"); }
      if (toMin(b.time) < toMin(m.start) || toMin(b.time) + b.duration > toMin(m.end)) { ok = false; reasons.push(`Works ${timeLabel(m.start)} to ${timeLabel(m.end)}`); }
      const c = clashes(all, m.id, b.date, b.time, b.duration, b.id);
      if (c.length) { ok = false; reasons.push(`Busy: visit at ${timeLabel(c[0].time)}${c[0].area ? " in " + c[0].area : ""}`); }
      const sameDay = all.filter((x) => x.id !== b.id && live(x) && x.assigneeId === m.id && x.date === b.date);
      if (coversArea(m, b.area)) { score += 3; reasons.push(`Covers ${b.area}`); }
      const near = sameDay.find((x) => x.area && b.area && norm(x.area) === norm(b.area));
      if (near) { score += 2; reasons.push(`Already in ${near.area} that day`); }
      score -= sameDay.length;
      if (ok) reasons.unshift(sameDay.length ? `Free, ${sameDay.length} other visit${sameDay.length > 1 ? "s" : ""} that day` : "Free all day");
      return { member: m, ok, score: score + (ok ? 100 : 0), reasons };
    })
    .sort((x, y) => y.score - x.score);
}

// Hour-by-hour availability for a date, for the booking grid.
export function dayGrid(team: TeamMember[], all: Booking[], date: string, duration: number, ignoreId?: string) {
  const wd = weekday(date);
  const hours: string[] = [];
  for (let h = DAY_START; h * 60 + duration <= DAY_END * 60; h++) hours.push(fromMin(h * 60));
  return team
    .filter((m) => m.active && m.role === "field")
    .map((m) => ({
      member: m,
      cells: hours.map((t) => {
        const working = m.days.includes(wd) && toMin(t) >= toMin(m.start) && toMin(t) + duration <= toMin(m.end);
        const own = all.find((b) => b.id !== ignoreId && live(b) && b.assigneeId === m.id && b.date === date && toMin(b.time) <= toMin(t) && toMin(b.time) + b.duration > toMin(t));
        const busy = !own && clashes(all, m.id, date, t, duration, ignoreId).length > 0;
        return { time: t, state: !working ? "off" : own ? "visit" : busy ? "travel" : "free", booking: own } as const;
      }),
    }));
}

export function waLink(phone: string, text: string) {
  let p = (phone || "").replace(/[^0-9]/g, "");
  if (p.length === 10) p = "91" + p;
  return `https://wa.me/${p}?text=${encodeURIComponent(text)}`;
}

export function msgToAssistant(b: Booking, m: TeamMember | undefined, appUrl: string) {
  return [
    `Hi ${m?.name || ""}, you have a ParentsEase home safety audit.`,
    `${dateLabel(b.date, { weekday: "long", day: "numeric", month: "long" })}, ${timeLabel(b.time)} (about ${Math.round(b.duration / 60 * 10) / 10} hours)`,
    `Parent: ${b.elderName}${b.elderAge ? `, ${b.elderAge}` : ""}`,
    `Address: ${b.address}${b.area ? `, ${b.area}` : ""}`,
    b.mapLink ? `Map: ${b.mapLink}` : "",
    `Family: ${b.familyName} ${b.familyPhone}`,
    b.notes ? `Note: ${b.notes}` : "",
    `Open the app and tap Start visit: ${appUrl}`,
  ].filter(Boolean).join("\n");
}

export function msgToFamily(b: Booking, m: TeamMember | undefined) {
  return [
    `Namaste ${b.familyName || ""}, your ParentsEase home safety audit for ${b.elderName} is booked for ${dateLabel(b.date, { weekday: "long", day: "numeric", month: "long" })} at ${timeLabel(b.time)}.`,
    m ? `${m.name} from ParentsEase will visit${m.phone ? ` (${m.phone})` : ""}.` : "We will share the name of the person visiting a day before.",
    `The visit takes about ${Math.round(b.duration / 60 * 10) / 10} hours. Please make sure your parent is at home and has eaten.`,
    "Reply here if you need to change the time.",
  ].join("\n");
}
