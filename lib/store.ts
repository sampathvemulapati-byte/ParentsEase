// Storage: Vercel Blob in production, a local .data folder in development.
// Everything (audit JSON, photos, screenshots, videos) lives in one place.
import { promises as fs } from "fs";
import path from "path";

const useBlob = () => !!process.env.BLOB_READ_WRITE_TOKEN;
const access = (): "public" | "private" =>
  process.env.BLOB_ACCESS === "public" ? "public" : "private";
const LOCAL_ROOT = path.join(process.cwd(), ".data");

function safe(p: string) {
  if (!/^[a-zA-Z0-9/_.-]+$/.test(p) || p.includes("..")) throw new Error("Bad path");
  return p;
}

export async function putFile(pathname: string, body: Buffer, contentType: string) {
  safe(pathname);
  if (useBlob()) {
    const { put } = await import("@vercel/blob");
    await put(pathname, body, {
      access: access(),
      contentType,
      addRandomSuffix: false,
      allowOverwrite: true,
      cacheControlMaxAge: 60,
    });
    return pathname;
  }
  const full = path.join(LOCAL_ROOT, pathname);
  await fs.mkdir(path.dirname(full), { recursive: true });
  await fs.writeFile(full, body);
  await fs.writeFile(full + ".type", contentType);
  return pathname;
}

export async function readFile(pathname: string): Promise<{ data: Buffer; contentType: string } | null> {
  safe(pathname);
  if (useBlob()) {
    const { get } = await import("@vercel/blob");
    const res = await get(pathname, { access: access(), useCache: false });
    if (!res || res.statusCode !== 200) return null;
    const ab = await new Response(res.stream).arrayBuffer();
    return { data: Buffer.from(ab), contentType: res.blob.contentType || "application/octet-stream" };
  }
  try {
    const full = path.join(LOCAL_ROOT, pathname);
    const data = await fs.readFile(full);
    let contentType = "application/octet-stream";
    try {
      contentType = await fs.readFile(full + ".type", "utf8");
    } catch {}
    return { data, contentType };
  } catch {
    return null;
  }
}

export async function putJSON(pathname: string, value: unknown) {
  return putFile(pathname, Buffer.from(JSON.stringify(value)), "application/json");
}

export async function readJSON<T>(pathname: string): Promise<T | null> {
  const f = await readFile(pathname);
  if (!f) return null;
  try {
    return JSON.parse(f.data.toString("utf8")) as T;
  } catch {
    return null;
  }
}

// Folder names directly under a prefix, e.g. listFolders("audits/") -> ["abc", "def"]
export async function listFolders(prefix: string): Promise<string[]> {
  safe(prefix);
  if (useBlob()) {
    const { list } = await import("@vercel/blob");
    const out: string[] = [];
    let cursor: string | undefined;
    do {
      const r: any = await list({ prefix, mode: "folded", cursor, limit: 1000 });
      for (const f of r.folders || []) out.push(f.slice(prefix.length).replace(/\/$/, ""));
      cursor = r.hasMore ? r.cursor : undefined;
    } while (cursor);
    return out;
  }
  try {
    const entries = await fs.readdir(path.join(LOCAL_ROOT, prefix), { withFileTypes: true });
    return entries.filter((e) => e.isDirectory()).map((e) => e.name);
  } catch {
    return [];
  }
}

export async function deletePrefix(prefix: string) {
  safe(prefix);
  if (useBlob()) {
    const { list, del } = await import("@vercel/blob");
    let cursor: string | undefined;
    do {
      const r = await list({ prefix, cursor, limit: 1000 });
      if (r.blobs.length) await del(r.blobs.map((b) => b.url));
      cursor = r.hasMore ? r.cursor : undefined;
    } while (cursor);
    return;
  }
  await fs.rm(path.join(LOCAL_ROOT, prefix), { recursive: true, force: true });
}

export const blobEnabled = useBlob;
export const blobAccess = access;

// Total bytes stored (photos, videos, reports), for the admin dashboard.
export async function storageBytes(): Promise<number> {
  if (useBlob()) {
    const { list } = await import("@vercel/blob");
    let total = 0;
    let cursor: string | undefined;
    do {
      const r = await list({ cursor, limit: 1000 });
      for (const b of r.blobs) total += b.size || 0;
      cursor = r.hasMore ? r.cursor : undefined;
    } while (cursor);
    return total;
  }
  async function walk(dir: string): Promise<number> {
    let n = 0;
    try {
      for (const e of await fs.readdir(dir, { withFileTypes: true })) {
        const p = path.join(dir, e.name);
        n += e.isDirectory() ? await walk(p) : (await fs.stat(p)).size;
      }
    } catch {}
    return n;
  }
  return walk(LOCAL_ROOT);
}
