import type { Role } from "./types";
export const canOT = (r: Role | null | undefined) => r === "ot" || r === "admin";
export const canBook = (r: Role | null | undefined) => r === "admin" || r === "sales";
export const ROLE_LABEL: Record<Role, string> = { field: "Field team", ot: "OT", admin: "Admin", sales: "Sales" };
