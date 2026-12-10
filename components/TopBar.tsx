"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Wordmark from "./Wordmark";
import type { Role } from "@/lib/types";
import { ROLE_LABEL } from "@/lib/roles";

const NAV: Record<Role, { href: string; label: string }[]> = {
  admin: [
    { href: "/console", label: "Schedule" },
    { href: "/", label: "Audits" },
    { href: "/console/dashboard", label: "Dashboard" },
    { href: "/console/team", label: "Team" },
    { href: "/admin", label: "Prices and AI" },
  ],
  sales: [{ href: "/console", label: "Schedule" }],
  ot: [
    { href: "/", label: "Audits" },
    { href: "/admin", label: "AI lessons and prices" },
  ],
  field: [{ href: "/", label: "My visits" }],
};

export default function TopBar({ role }: { role: Role }) {
  const path = usePathname();
  async function logout() {
    await fetch("/api/logout", { method: "POST" });
    location.href = "/login";
  }
  return (
    <header className="topbar">
      <div className="wrap">
        <Link href={role === "sales" ? "/console" : "/"} className="brand">
          <Wordmark size={19} tone="light" /><span className="sub hide-sm">{role === "admin" || role === "sales" ? "Back office" : "Home safety audit"}</span>
        </Link>
        <nav className="nav">
          {NAV[role].map((n) => <Link key={n.href} href={n.href} aria-current={path === n.href ? "page" : undefined}>{n.label}</Link>)}
          <span className="role hide-sm">{ROLE_LABEL[role]}</span>
          <button onClick={logout}>Sign out</button>
        </nav>
      </div>
    </header>
  );
}
