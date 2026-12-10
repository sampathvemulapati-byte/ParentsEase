import { getCatalog, saveCatalog } from "@/lib/audits";
import { fail, json, requireRole } from "@/lib/http";
import type { Catalog, Kit, Product } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  const { res } = await requireRole();
  if (res) return res;
  return json({ catalog: await getCatalog() });
}

export async function PUT(req: Request) {
  const { res } = await requireRole("ot");
  if (res) return res;
  const body = (await req.json().catch(() => null)) as { catalog?: Catalog } | null;
  const c = body?.catalog;
  if (!c || !Array.isArray(c.products) || !Array.isArray(c.kits)) return fail("Nothing to save.");
  const num = (v: any) => (v === null || v === "" || v === undefined ? null : isFinite(Number(v)) ? Math.max(0, Number(v)) : null);
  const clean: Catalog = {
    updatedAt: "",
    products: c.products.slice(0, 200).map((p) => ({
      id: String(p.id).replace(/[^a-z0-9-]/g, "").slice(0, 40),
      name: String(p.name || "").slice(0, 120),
      area: (p.area === "bathroom" || p.area === "home" ? p.area : "personal") as Product["area"],
      price: num(p.price),
      note: String(p.note || "").slice(0, 200),
    })).filter((p) => p.id && p.name),
    kits: c.kits.slice(0, 30).map((k) => ({
      id: String(k.id).replace(/[^a-z0-9-]/g, "").slice(0, 40),
      name: String(k.name || "").slice(0, 120),
      area: (k.area === "bathroom" || k.area === "home" ? k.area : "both") as Kit["area"],
      productIds: (k.productIds || []).map(String),
      price: num(k.price),
    })).filter((k) => k.id && k.name),
    services: (Array.isArray(c.services) ? c.services : []).slice(0, 50).map((x) => ({
      id: String(x.id).replace(/[^a-z0-9-]/g, "").slice(0, 40),
      price: num(x.price),
    })).filter((x) => x.id),
  };
  return json({ catalog: await saveCatalog(clean) });
}
