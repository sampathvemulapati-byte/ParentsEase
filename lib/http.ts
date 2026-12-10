import { NextResponse } from "next/server";
import { getRole } from "./auth";
import type { Role } from "./types";

export const json = (data: unknown, status = 200) => NextResponse.json(data, { status });
export const fail = (message: string, status = 400) => NextResponse.json({ error: message }, { status });

export async function requireRole(...allowed: Role[]) {
  const role = await getRole();
  if (!role) return { role: null, res: fail("Please sign in again.", 401) };
  // the admin passes every check
  if (allowed.length && !allowed.includes(role) && role !== "admin") return { role, res: fail(allowed.includes("ot") ? "Only the OT can do this." : "You don't have access to this.", 403) };
  return { role, res: null };
}
