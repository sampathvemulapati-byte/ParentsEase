"use client";
import Link from "next/link";
import Mark from "./Mark";
import type { Role } from "@/lib/types";

export default function TopBar({ role }: { role: Role }) {
  async function logout() {
    await fetch("/api/logout", { method: "POST" });
    location.href = "/login";
  }
  return (
    <header className="topbar">
      <div className="wrap">
        <Link href="/" className="brand">
          <Mark /> <span>ParentsEase <span className="muted hide-sm" style={{ fontWeight: 600 }}>Home Audit</span></span>
        </Link>
        <nav className="nav">
          <Link href="/">Audits</Link>
          {role === "ot" && <Link href="/admin">AI lessons and prices</Link>}
          <span className="pill st-approved hide-sm" style={{ alignSelf: "center" }}>{role === "ot" ? "OT" : "Field expert"}</span>
          <button onClick={logout}>Sign out</button>
        </nav>
      </div>
    </header>
  );
}
