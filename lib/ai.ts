import Anthropic from "@anthropic-ai/sdk";
import { readFile } from "./store";
import { presetFor, readMobility, visibleFindings } from "./domain";
import type { Audit, Catalog, Finding, Lesson, Room, Severity, Summary } from "./types";
import { EVIDENCE_LINE, HOME_TYPES, ROOM_INDIA, homeTypeNotes, toiletNotes } from "./india";
import { newId } from "./auth";

const MODEL = () => process.env.CLAUDE_MODEL || "claude-sonnet-5-5";
const MAX_IMAGES = 10;

export const aiEnabled = () => !!process.env.ANTHROPIC_API_KEY;

function client() {
  return new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
}

const FRAMEWORK = `You are assisting a ParentsEase home safety audit for an older person in India. A trained field expert photographed the home and recorded short videos; you see still images (photos and screenshots taken from the videos). A qualified occupational therapist (OT) will review and edit everything you say before the family sees it, so be specific, honest about uncertainty, and never overstate.

Base your judgement on accepted fall-prevention practice: the CDC STEADI home fall-prevention checklist, the Home Falls and Accidents Screening Tool (HOME FAST) and the Home Safety Self-Assessment Tool (HSSAT), read in the context of Indian homes, and, for fixtures such as grab bars, handrails and toilets, India's Harmonised Guidelines and Standards for Universal Accessibility (MoHUA, 2021).

Indian-home hazards to look for: wet bathroom floors with no separate dry area; Indian squat toilets; low plastic bathing stools (patla) and heavy water buckets; people using taps, washbasins or towel rods as grab bars; steps or raised thresholds at bathroom doors; polished marble or vitrified tile; loose dhurries, rugs and doormats; trailing wires and extension boards; floor seating and getting up from the floor; puja areas with oil and lit diyas; stairs with no handrail or one side only; dark corridors and power cuts; daily-use items on high shelves; high clotheslines; mosquito nets and low or high beds; no phone or SOS button within reach.

Rules:
- Report only what you can see in the images or what the notes state. If an image is unclear, dark or does not show the area, say so in "note" instead of guessing.
- Do not state measurements of this home. You may mention a typical guideline range only as "about", for the OT to check.
- Do not identify or describe people; ignore faces.
- Severity: "high" = likely to cause a fall or injury soon for this person; "medium" = a real risk that should be fixed; "low" = worth improving.
- For each hazard give the index of the one image that shows it best and an approximate point on that image (x and y from 0 to 1, from the top-left), or null if it cannot be pointed to.
- Write for a worried son or daughter: plain English, short sentences, no jargon.`;

function lessonsFor(lessons: Lesson[], roomKey: string) {
  const rel = lessons.filter((l) => l.active && (l.roomKey === roomKey || l.roomKey === null));
  return rel.slice(-25).map((l) => `- ${l.text}`).join("\n");
}

function roomPrompt(a: Audit, room: Room, cat: Catalog, imageList: string, lessons: Lesson[]) {
  const preset = presetFor(room.key);
  const home = homeTypeNotes(a.home.type);
  const toilets = room.key === "bathroom" || /bath|toilet|wc/i.test(room.label) ? toiletNotes(a.home.toilets || []) : "";
  const learned = lessonsFor(lessons, room.key);
  const mob = readMobility(a)
    .map((m) => `- ${m.label}: ${m.detail}`)
    .join("\n");
  const products = cat.products.map((p) => `${p.id}: ${p.name}${p.note ? ` (${p.note})` : ""}`).join("\n");
  return `${FRAMEWORK}

THE PERSON
Age: ${a.elder.age ?? "not given"}. Sex: ${a.elder.sex || "not given"}. Lives with: ${a.elder.livesWith || "not given"}.
Health and mobility as told to the expert: ${a.elder.conditions || "not given"}.
Walking aid: ${a.mobility.walkingAid || "none mentioned"}. Vision: ${a.mobility.vision || "not mentioned"}.
Mobility tests:
${mob || "- not done"}

THE HOME
Type: ${HOME_TYPES.find((h) => h.key === a.home.type)?.label || a.home.type || "not given"}. Floor: ${a.home.floor || "not given"}. Area: ${a.home.area || "not given"}.
${home ? `What is typical in this kind of Indian home: ${home}` : ""}
${toilets ? `Toilet types in this home, and what to watch for:\n${toilets}` : ""}
${EVIDENCE_LINE}

THE ROOM: ${room.label}
What to check here: ${preset?.checks || "general fall hazards"}.
Indian-home specifics for this room: ${ROOM_INDIA[room.key] || ROOM_INDIA[preset?.key || ""] || "use the general checks"}.
Field expert's notes: ${room.notes || "none"}
${learned ? `\nLESSONS FROM OUR OCCUPATIONAL THERAPISTS' PAST CORRECTIONS (follow these):\n${learned}\n` : ""}

IMAGES (in order, index starts at 0):
${imageList}

PARENTSEASE PRODUCTS (use only these ids in productIds; leave the list empty if no product fixes it):
${products}

Reply with only this JSON, no other text:
{"findings":[{"title":"short name of the hazard","severity":"high|medium|low","imageIndex":0,"pin":{"x":0.5,"y":0.5},"why":"why this matters for this person, one or two sentences","fix":"what to do, concrete, one or two sentences","productIds":["grab-toilet"]}],
"goodPoints":["things already done well, short"],
"note":"anything the OT should know, such as images that were unclear or areas not shown; empty if none"}
Give at most 8 findings, most serious first.`;
}

function parseJSON<T>(text: string): T {
  const t = text.trim();
  try {
    return JSON.parse(t);
  } catch {}
  const fence = t.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fence) return JSON.parse(fence[1]);
  const s = t.indexOf("{");
  const e = t.lastIndexOf("}");
  if (s >= 0 && e > s) return JSON.parse(t.slice(s, e + 1));
  throw new Error("The AI reply was not in the expected format.");
}

const sevOk = (s: any): Severity => (s === "high" || s === "medium" || s === "low" ? s : "medium");
const clamp01 = (n: any) => (typeof n === "number" && isFinite(n) ? Math.min(1, Math.max(0, n)) : null);

export async function analyseRoom(a: Audit, room: Room, cat: Catalog, lessons: Lesson[] = []): Promise<Pick<Room, "findings" | "goodPoints" | "aiNote">> {
  const media = room.media.slice(0, MAX_IMAGES);
  if (!media.length && !room.notes.trim()) {
    return { findings: [], goodPoints: [], aiNote: "No photos or notes for this room yet." };
  }
  // Keep OT-written findings; replace earlier AI findings.
  const keep = room.findings.filter((f) => f.source === "ot");

  if (!aiEnabled()) {
    const m = media[0];
    return {
      findings: [
        ...keep,
        {
          id: newId(8),
          title: "Demo finding: add your Anthropic API key to get real analysis",
          severity: "medium",
          mediaId: m ? m.id : null,
          pin: m ? { x: 0.5, y: 0.6 } : null,
          why: "The app is running in demo mode, so this is a placeholder and not a real assessment.",
          fix: "Set ANTHROPIC_API_KEY in Vercel, then run the analysis again.",
          productIds: [],
          source: "ai",
        },
      ],
      goodPoints: [],
      aiNote: "Demo mode: no AI key set.",
    };
  }

  const blocks: any[] = [];
  const lines: string[] = [];
  for (let i = 0; i < media.length; i++) {
    const f = await readFile(media[i].path);
    if (!f) continue;
    const type = /png/.test(f.contentType) ? "image/png" : /webp/.test(f.contentType) ? "image/webp" : "image/jpeg";
    blocks.push({ type: "image", source: { type: "base64", media_type: type, data: f.data.toString("base64") } });
    const d = media[i];
    lines.push(`${blocks.length - 1}: ${d.kind === "frame" ? `screenshot from a video at ${Math.round(d.t || 0)} s` : "photo"}${d.caption ? ` – ${d.caption}` : ""}`);
  }
  const indexToMedia = media.filter((_, i) => i < blocks.length);
  blocks.push({ type: "text", text: roomPrompt(a, room, cat, lines.join("\n") || "none", lessons) });

  const res = await client().messages.create({
    model: MODEL(),
    max_tokens: 3000,
    messages: [{ role: "user", content: blocks }],
  });
  const text = res.content.map((b: any) => (b.type === "text" ? b.text : "")).join("");
  const out = parseJSON<any>(text);
  const ids = new Set(cat.products.map((p) => p.id));
  const findings: Finding[] = (Array.isArray(out.findings) ? out.findings : []).slice(0, 8).map((x: any) => {
    const idx = Number.isInteger(x.imageIndex) ? x.imageIndex : -1;
    const m = idx >= 0 && idx < indexToMedia.length ? indexToMedia[idx] : null;
    const px = clamp01(x?.pin?.x);
    const py = clamp01(x?.pin?.y);
    return {
      id: newId(8),
      title: String(x.title || "Hazard").slice(0, 140),
      severity: sevOk(x.severity),
      mediaId: m ? m.id : null,
      pin: m && px != null && py != null ? { x: px, y: py } : null,
      why: String(x.why || "").slice(0, 600),
      fix: String(x.fix || "").slice(0, 600),
      productIds: (Array.isArray(x.productIds) ? x.productIds : []).map(String).filter((id: string) => ids.has(id)),
      source: "ai",
      aiTitle: String(x.title || "Hazard").slice(0, 140),
      aiSeverity: sevOk(x.severity),
    };
  });
  return {
    findings: [...keep, ...findings],
    goodPoints: (Array.isArray(out.goodPoints) ? out.goodPoints : []).map(String).slice(0, 6),
    aiNote: String(out.note || "").slice(0, 600),
  };
}

export async function summarise(a: Audit): Promise<Omit<Summary, "generatedAt">> {
  const fs = visibleFindings(a);
  const mob = readMobility(a);
  const fallback = (): Omit<Summary, "generatedAt"> => {
    const highs = fs.filter((x) => x.f.severity === "high");
    const overall: Severity = highs.length >= 2 || mob.some((m) => m.level === "high") ? "high" : highs.length || fs.length >= 3 ? "medium" : "low";
    return {
      overall,
      headline: `${fs.length} hazards found across ${a.rooms.filter((r) => r.findings.some((f) => !f.hidden)).length} rooms, ${highs.length} of them high priority.`,
      topActions: fs
        .sort((x, y) => (x.f.severity === y.f.severity ? 0 : x.f.severity === "high" ? -1 : 1))
        .slice(0, 5)
        .map((x) => `${x.room.label}: ${x.f.fix || x.f.title}`),
      needsInPersonOT: highs.length > 0 || !!a.mobility.fellLastYear,
      inPersonReason: highs.length ? "High-priority hazards were found." : "",
    };
  };
  if (!aiEnabled()) return fallback();

  const lines = fs.map((x) => `- [${x.f.severity}] ${x.room.label}: ${x.f.title}. Fix: ${x.f.fix}`).join("\n");
  const prompt = `${FRAMEWORK}

You are now writing the summary at the top of the family report. Person: age ${a.elder.age ?? "not given"}, ${a.elder.sex || "sex not given"}; health as told: ${a.elder.conditions || "not given"}.
Mobility tests:
${mob.map((m) => `- ${m.label}: ${m.detail}`).join("\n") || "- not done"}
Hazards found (already checked room by room):
${lines || "- none"}

Reply with only this JSON:
{"overall":"high|medium|low","headline":"two short sentences for the family: the overall picture and the single most important thing to do","topActions":["up to 5 actions in priority order, each one sentence, naming the room"],"needsInPersonOT":true,"inPersonReason":"one sentence, or empty"}
Mark overall "high" if there is a recent fall with any high hazard, or several high hazards, or failed mobility tests with bathroom hazards. Recommend an in-person OT visit when mobility tests are below the cut-offs, there was a fall in the past year, or hazards need measuring on site.`;
  try {
    const res = await client().messages.create({ model: MODEL(), max_tokens: 1500, messages: [{ role: "user", content: prompt }] });
    const text = res.content.map((b: any) => (b.type === "text" ? b.text : "")).join("");
    const o = parseJSON<any>(text);
    return {
      overall: sevOk(o.overall),
      headline: String(o.headline || "").slice(0, 500),
      topActions: (Array.isArray(o.topActions) ? o.topActions : []).map(String).slice(0, 5),
      needsInPersonOT: !!o.needsInPersonOT,
      inPersonReason: String(o.inPersonReason || "").slice(0, 300),
    };
  } catch {
    return fallback();
  }
}
