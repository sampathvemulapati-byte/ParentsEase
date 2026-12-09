import { getAudit } from "@/lib/audits";
import { newId } from "@/lib/auth";
import { fail, json, requireRole } from "@/lib/http";
import { putFile } from "@/lib/store";
import type { MediaItem } from "@/lib/types";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

export async function POST(req: Request, ctx: Ctx) {
  const { res } = await requireRole();
  if (res) return res;
  const id = (await ctx.params).id;
  const a = await getAudit(id);
  if (!a) return fail("Audit not found.", 404);
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!file || typeof file === "string") return fail("No image received.");
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return fail("Only JPEG, PNG or WebP images.");
  if (file.size > 8 * 1024 * 1024) return fail("Image is larger than 8 MB.");
  const mid = newId(10);
  const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const path = `audits/${id}/media/${mid}.${ext}`;
  await putFile(path, Buffer.from(await file.arrayBuffer()), file.type);
  const kind = form.get("kind") === "frame" ? "frame" : "photo";
  const t = Number(form.get("t"));
  const videoPath = String(form.get("videoPath") || "");
  const caption = String(form.get("caption") || "").slice(0, 120);
  const item: MediaItem = {
    id: mid,
    path,
    kind,
    createdAt: new Date().toISOString(),
    ...(kind === "frame" && isFinite(t) ? { t } : {}),
    ...(caption ? { caption } : {}),
    ...(videoPath && videoPath.startsWith(`audits/${id}/`) ? { videoPath } : {}),
  };
  return json({ item });
}
