"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { ROOM_PRESETS } from "@/lib/domain";
import type { Lesson } from "@/lib/types";

const KIND: Record<string, string> = { removed: "Removed by OT", severity: "Severity changed", added: "Missed by AI", note: "OT guidance" };

export default function LessonsEditor() {
  const [list, setList] = useState<Lesson[] | null>(null);
  const [msg, setMsg] = useState("");
  const [text, setText] = useState("");
  const [room, setRoom] = useState("");
  useEffect(() => { api<{ lessons: Lesson[] }>("/api/lessons").then((d) => setList(d.lessons)).catch((e) => setMsg(e.message)); }, []);
  async function act(body: object) {
    try { const d = await api<{ lessons: Lesson[] }>("/api/lessons", { method: "POST", body: JSON.stringify(body) }); setList(d.lessons); setMsg(""); return true; }
    catch (e: any) { setMsg(e.message); return false; }
  }
  const roomName = (k: string | null) => (k ? ROOM_PRESETS.find((r) => r.key === k)?.label || k : "All rooms");
  return (
    <main className="wrap stack" style={{ paddingBlock: 28 }} id="lessons">
      <h1>What the AI has learned</h1>
      <p className="muted">Every time an OT signs off an audit, their corrections become lessons. The AI reads the lessons for a room before it looks at the next home. Switch off any lesson that is wrong. {msg && <b style={{ color: "var(--ink)" }}>{msg}</b>}</p>
      <section className="panel stack">
        <h2>Add a lesson</h2>
        <div className="row" style={{ alignItems: "end" }}>
          <label className="f" style={{ width: 200 }}>Room
            <select id="lesson-room" value={room} onChange={(e) => setRoom(e.target.value)}>
              <option value="">All rooms</option>
              {ROOM_PRESETS.map((r) => <option key={r.key} value={r.key}>{r.label}</option>)}
            </select>
          </label>
          <label className="f grow">Lesson<input id="lesson-text" type="text" value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. Ask whether the person bathes sitting on a low stool; if so, suggest a shower chair." /></label>
          <button className="btn primary" id="lesson-add" onClick={async () => { if (await act({ action: "add", text, roomKey: room || null })) setText(""); }}>Add</button>
        </div>
      </section>
      <section className="panel stack">
        <h2>Lessons ({list?.filter((l) => l.active).length ?? 0} active)</h2>
        {!list && <p className="muted">Loading…</p>}
        {list && !list.length && <p className="muted">No lessons yet. They appear after the first OT sign-off.</p>}
        {list && [...list].reverse().map((l) => (
          <div key={l.id} className="row card" style={{ opacity: l.active ? 1 : 0.5 }}>
            <div className="grow" style={{ minWidth: 240 }}>
              <div className="small muted">{KIND[l.kind] || l.kind} · {roomName(l.roomKey)} · {new Date(l.createdAt).toLocaleDateString("en-IN")}</div>
              <div>{l.text}</div>
            </div>
            <button className="btn quiet small" onClick={() => act({ action: "toggle", id: l.id })}>{l.active ? "Switch off" : "Switch on"}</button>
            <button className="btn quiet small" style={{ color: "var(--high)" }} onClick={() => act({ action: "delete", id: l.id })}>Remove</button>
          </div>
        ))}
      </section>
    </main>
  );
}
