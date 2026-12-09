"use client";
import type { Severity } from "@/lib/types";

export interface PinMark { n: number; x: number; y: number; sev: Severity }

export default function Shot({ src, alt, pins = [], onPick }: { src: string; alt: string; pins?: PinMark[]; onPick?: (x: number, y: number) => void }) {
  return (
    <div
      className={"shot" + (onPick ? " pick" : "")}
      onClick={(e) => {
        if (!onPick) return;
        const r = (e.currentTarget as HTMLDivElement).getBoundingClientRect();
        onPick(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)));
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} loading="lazy" />
      {pins.map((p) => (
        <span key={p.n + ":" + p.x} className={"pin " + p.sev} style={{ left: p.x * 100 + "%", top: p.y * 100 + "%" }}>
          {p.n}
        </span>
      ))}
    </div>
  );
}
