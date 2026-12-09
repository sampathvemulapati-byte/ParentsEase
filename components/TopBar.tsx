"use client";
import Link from "next/link";
import Wordmark from "./Wordmark";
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
          <Wordmark size={19} tone="light" /><span className="sub hide-sm">Home safety audit</span>
        </Link>
        <nav className="nav">
          <Link href="/">Audits</Link>
          {role === "ot" && <Link href="/admin">AI lessons and prices</Link>}
          <span className="role hide-sm">{role === "ot" ? "OT" : "Field team"}</span>
          <button onClick={logout}>Sign out</button>
        </nav>
      </div>
    </header>
  );
}
