import { getAudit } from "@/lib/audits";
import { getRole } from "@/lib/auth";
import { readFile } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const u = new URL(req.url);
  const p = u.searchParams.get("p") || "";
  const k = u.searchParams.get("k") || "";
  const m = p.match(/^audits\/([a-z0-9]{6,20})\/(media|video)\/[a-zA-Z0-9._-]+$/);
  if (!m) return new Response("Not found", { status: 404 });
  let ok = !!(await getRole());
  if (!ok && k) {
    const a = await getAudit(m[1]);
    ok = !!a && a.status === "approved" && a.reportKey === k;
  }
  if (!ok) return new Response("Not allowed", { status: 403 });
  const f = await readFile(p);
  if (!f) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(f.data), {
    headers: { "content-type": f.contentType, "cache-control": "private, max-age=86400, immutable" },
  });
}
