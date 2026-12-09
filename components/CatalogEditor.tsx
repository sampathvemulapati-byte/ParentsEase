"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import type { Catalog } from "@/lib/types";

export default function CatalogEditor() {
  const [c, setC] = useState<Catalog | null>(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { api<{ catalog: Catalog }>("/api/catalog").then((d) => setC(d.catalog)).catch((e) => setMsg(e.message)); }, []);
  if (!c) return <main className="wrap" style={{ paddingBlock: 32 }}><p className="muted">{msg || "Loading…"}</p></main>;

  const setPrice = (kind: "products" | "kits", id: string, v: string) =>
    setC({ ...c, [kind]: (c[kind] as any[]).map((x) => (x.id === id ? { ...x, price: v === "" ? null : Number(v) } : x)) } as Catalog);
  async function save() {
    setBusy(true);
    try { const d = await api<{ catalog: Catalog }>("/api/catalog", { method: "PUT", body: JSON.stringify({ catalog: c }) }); setC(d.catalog); setMsg("Prices saved."); }
    catch (e: any) { setMsg(e.message); }
    setBusy(false);
  }
  const AREA = { bathroom: "Bathroom", home: "Home", personal: "Personal", both: "Home + bathroom" } as Record<string, string>;
  return (
    <main className="wrap stack" style={{ paddingBlock: 28 }}>
      <div className="row"><h1 className="grow">Products and prices</h1><button className="btn primary big" onClick={save} disabled={busy}>{busy ? "Saving…" : "Save prices"}</button></div>
      <p className="muted">Prices in rupees, including GST and installation. Leave a price empty to show “Price on request” on reports. {msg && <b style={{ color: "var(--ink)" }}>{msg}</b>}</p>
      <section className="panel stack">
        <h2>Kits</h2>
        {c.kits.map((k) => (
          <div key={k.id} className="row card">
            <div className="grow" style={{ minWidth: 220 }}><b>{k.name}</b><div className="muted small">{k.productIds.map((pid) => c.products.find((p) => p.id === pid)?.name).filter(Boolean).join(", ")}</div></div>
            <label className="f" style={{ width: 160 }}>Price (₹)<input type="number" min={0} value={k.price ?? ""} onChange={(e) => setPrice("kits", k.id, e.target.value)} /></label>
          </div>
        ))}
      </section>
      <section className="panel stack">
        <h2>Single products</h2>
        {c.products.map((p) => (
          <div key={p.id} className="row card">
            <div className="grow" style={{ minWidth: 220 }}><b>{p.name}</b><div className="muted small">{AREA[p.area]}{p.note ? ` · ${p.note}` : ""}</div></div>
            <label className="f" style={{ width: 160 }}>Price (₹)<input type="number" min={0} value={p.price ?? ""} onChange={(e) => setPrice("products", p.id, e.target.value)} /></label>
          </div>
        ))}
      </section>
    </main>
  );
}
