"use client";
import type { Audit, MediaItem } from "./types";

export const fileUrl = (path: string, key?: string) => `/api/file?p=${encodeURIComponent(path)}${key ? `&k=${encodeURIComponent(key)}` : ""}`;

export async function api<T = any>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { ...init, headers: { "content-type": "application/json", ...(init?.headers || {}) } });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401) {
    location.href = "/login";
    throw new Error("Signed out");
  }
  if (!res.ok) throw new Error(data.error || "Something went wrong.");
  return data as T;
}

// Shrink a photo to at most `max` px on the long side, JPEG.
export async function compressImage(file: Blob, max = 1600, quality = 0.82): Promise<Blob> {
  const bmp = await createImageBitmap(file).catch(() => null);
  if (!bmp) throw new Error("This photo format cannot be read here. Use the camera's JPEG setting.");
  const s = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * s);
  c.height = Math.round(bmp.height * s);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close?.();
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("Could not prepare the photo."))), "image/jpeg", quality));
}

// Pull evenly spaced screenshots from a video file, in the browser.
export async function extractFrames(file: File, onStep?: (i: number, n: number) => void): Promise<{ blob: Blob; t: number }[]> {
  const url = URL.createObjectURL(file);
  const v = document.createElement("video");
  v.muted = true;
  v.playsInline = true;
  v.preload = "auto";
  v.src = url;
  try {
    await new Promise<void>((res, rej) => {
      v.onloadeddata = () => res();
      v.onerror = () => rej(new Error("This video format cannot be read here."));
      v.load();
    });
    const d = isFinite(v.duration) && v.duration > 0 ? v.duration : 1;
    const n = Math.max(2, Math.min(6, Math.round(d / 3)));
    const out: { blob: Blob; t: number }[] = [];
    const max = 1280;
    for (let i = 0; i < n; i++) {
      const t = Math.min(d - 0.05, (d * (i + 0.5)) / n);
      await new Promise<void>((res) => {
        const done = () => { v.removeEventListener("seeked", done); res(); };
        v.addEventListener("seeked", done);
        v.currentTime = t;
        setTimeout(done, 4000);
      });
      const s = Math.min(1, max / Math.max(v.videoWidth || max, v.videoHeight || max));
      const c = document.createElement("canvas");
      c.width = Math.round((v.videoWidth || 1280) * s);
      c.height = Math.round((v.videoHeight || 720) * s);
      c.getContext("2d")!.drawImage(v, 0, 0, c.width, c.height);
      const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", 0.82));
      if (blob) out.push({ blob, t });
      onStep?.(i + 1, n);
    }
    return out;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function uploadImage(auditId: string, blob: Blob, extra: Record<string, string> = {}): Promise<MediaItem> {
  const fd = new FormData();
  fd.append("file", new File([blob], "image.jpg", { type: blob.type || "image/jpeg" }));
  for (const [k, v] of Object.entries(extra)) fd.append(k, v);
  const res = await fetch(`/api/audits/${auditId}/media`, { method: "POST", body: fd });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Upload failed.");
  return data.item;
}

// Serialised autosave: one request at a time, latest state wins.
export function makeSaver(onState: (s: "saving" | "saved" | "error", msg?: string) => void) {
  let pending: Audit | null = null;
  let running = false;
  let timer: any = null;
  async function flush() {
    if (running || !pending) return;
    running = true;
    const a = pending;
    pending = null;
    onState("saving");
    try {
      await api(`/api/audits/${a.id}`, { method: "PUT", body: JSON.stringify({ audit: a }) });
      onState(pending ? "saving" : "saved");
    } catch (e: any) {
      onState("error", e.message);
    } finally {
      running = false;
      if (pending) flush();
    }
  }
  return {
    queue(a: Audit, delay = 700) {
      pending = a;
      clearTimeout(timer);
      timer = setTimeout(flush, delay);
    },
    async now(a: Audit) {
      pending = a;
      clearTimeout(timer);
      await flush();
      while (running) await new Promise((r) => setTimeout(r, 100));
    },
  };
}
