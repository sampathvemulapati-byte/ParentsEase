import crypto from "crypto";
import { cookies } from "next/headers";
import type { Role } from "./types";

const COOKIE = "pe_session";
const DAYS = 14;

function secret() {
  return (
    process.env.SESSION_SECRET ||
    "pe:" + (process.env.FIELD_PASSCODE || "") + ":" + (process.env.OT_PASSCODE || "") + ":" + (process.env.ANTHROPIC_API_KEY || "").slice(-12)
  );
}

function sign(v: string) {
  return crypto.createHmac("sha256", secret()).update(v).digest("base64url");
}

export function roleForPasscode(code: string): Role | null {
  const c = (code || "").trim();
  if (!c) return null;
  const eq = (a?: string) =>
    !!a && a.length === c.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(c));
  if (eq(process.env.ADMIN_PASSCODE)) return "admin";
  if (eq(process.env.SALES_PASSCODE)) return "sales";
  // Until a separate admin passcode is set, the OT passcode also opens the admin console.
  if (eq(process.env.OT_PASSCODE)) return process.env.ADMIN_PASSCODE ? "ot" : "admin";
  if (eq(process.env.FIELD_PASSCODE)) return "field";
  // Local development only: allow demo passcodes when nothing is configured.
  if (!process.env.OT_PASSCODE && !process.env.FIELD_PASSCODE && process.env.NODE_ENV !== "production") {
    if (c === "ot-demo") return "ot";
    if (c === "admin-demo") return "admin";
    if (c === "sales-demo") return "sales";
    if (c === "field-demo") return "field";
  }
  return null;
}

export function makeSession(role: Role) {
  const exp = Date.now() + DAYS * 864e5;
  const v = `${role}.${exp}`;
  return `${v}.${sign(v)}`;
}

export async function setSession(role: Role) {
  const jar = await cookies();
  jar.set(COOKIE, makeSession(role), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: DAYS * 86400,
  });
}

export async function clearSession() {
  const jar = await cookies();
  jar.delete(COOKIE);
}

export async function getRole(): Promise<Role | null> {
  const jar = await cookies();
  const raw = jar.get(COOKIE)?.value;
  if (!raw) return null;
  const parts = raw.split(".");
  if (parts.length !== 3) return null;
  const [role, exp, sig] = parts;
  const v = `${role}.${exp}`;
  const good = sign(v);
  if (sig.length !== good.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(good))) return null;
  if (Number(exp) < Date.now()) return null;
  return role === "ot" || role === "field" || role === "admin" || role === "sales" ? (role as Role) : null;
}

export function newId(len = 10) {
  return crypto.randomBytes(16).toString("base64url").replace(/[^a-zA-Z0-9]/g, "").slice(0, len).toLowerCase();
}

// The admin can do everything the OT can.
export const canOT = (r: Role | null | undefined) => r === "ot" || r === "admin";
export const canBook = (r: Role | null | undefined) => r === "admin" || r === "sales";
export const adminIsSeparate = () => !!process.env.ADMIN_PASSCODE;
