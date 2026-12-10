import Anthropic from "@anthropic-ai/sdk";
import { readFile } from "./store";
import { presetFor, readMobility, visibleFindings } from "./domain";
import type { Audit, Catalog, Finding, Lesson, Room, Severity, Summary } from "./types";
import { EVIDENCE_LINE, HOME_TYPES, ROOM_INDIA, homeTypeNotes, toiletNotes } from "./india";
import { newId } from "./auth";
import { OVERLAY_IDS } from "./overlays";
import { readLife, LEVEL_LABEL } from "./needs";
import type { CallUsage } from "./usage";

const usageOf = (res: any): CallUsage => ({ model: MODEL(), input: Number(res?.usage?.input_tokens) || 0, output: Number(res?.usage?.output_tokens) || 0 });

const MODEL = () => process.env.CLAUDE_MODEL || "claude-sonnet-5-5";
const MAX_IMAGES = 10;

export const aiEnabled = () => !!process.env.ANTHROPIC_API_KEY;

function client() {
  return new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
}

const FRAMEWORK = `You are assisting a ParentsEase home safety audit for an older person in India. A trained field assistant photographed the home; you see still images (photos and screenshots taken from videos). A qualified occupational therapist (OT) reviews and edits everything you say before the family sees it.

STANDARDS TO APPLY
- World Guidelines for Falls Prevention and Management for Older Adults (2022): people at high fall risk should get a multifactorial assessment and personalised interventions; home hazard modification works best when an OT leads it and it is matched to the person's abilities and routines; strength and balance exercise is the best-proven single intervention; adapt to low-resource settings.
- India: Comprehensive Geriatric Assessment as taught under the National Programme for Health Care of the Elderly (NPHCE) and the NHSRC elderly-care manual: function depends on the person's capacity AND their home, so judge each hazard against THIS person's mobility, eyesight and health.
- NICE NG249 (2025) falls assessment and prevention, CDC STEADI, HOME FAST and HSSAT checklists.
- India's Harmonised Guidelines and Standards for Universal Accessibility (MoHUA, 2021) for grab bars, handrails, thresholds, ramps and toilets.

HOW TO AVOID MISTAKES (most important)
- Report a hazard only if you can point to it in a specific image or it is stated in the notes. Never infer objects that are out of frame. If the toilet, a rail, a mat or a switch is not visible, do not say it is missing; say "not visible in the photos" in the note instead.
- For every finding fill "evidence": the exact thing you see in that image that shows the problem (for example "the tap on the right wall is the only thing within reach of the squat pan"). If you cannot write the evidence, do not report the finding.
- "confidence": "seen" = clearly visible; "likely" = visible but partly unclear; "check" = needs the OT to confirm on site. Use "check" rather than guessing. Never give "high" severity to a "check" finding.
- Do not state measurements of this home (heights, widths, slopes). You may mention a guideline range as "about", for the OT to check.
- Ignore faces and people.
- Do not repeat the same hazard twice in one room.

SEVERITY: "high" = likely to cause a fall or injury soon for this person; "medium" = a real risk that should be fixed; "low" = worth improving.

SOLUTIONS
- For each hazard, lead with the ParentsEase product, kit or service that fixes it (put its ids in productIds), and write "fix" so it names that solution first. Only when no product or service fits, give a no-cost fix.
- Put any simple no-cost step (move a mat, keep a torch by the bed, sit to bathe) in "freeTip", one short sentence, or leave it empty.

Write for a worried son or daughter: plain English, short sentences, no jargon.`;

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
{"findings":[{"title":"short name of the hazard","severity":"high|medium|low","confidence":"seen|likely|check","imageIndex":0,"pin":{"x":0.5,"y":0.5},"evidence":"what exactly in that image shows it","why":"why this matters for this person, one or two sentences","fix":"the ParentsEase solution first, then how it helps, one or two sentences","freeTip":"optional no-cost step, or empty","productIds":["grab-toilet"],"overlay":{"productId":"grab-toilet","x":0.62,"y":0.45,"w":0.25,"angle":0}}],
"goodPoints":["things already done well, short"],
"note":"anything the OT should know, such as images that were unclear or areas not shown; empty if none"}
Give at most 8 findings, most serious first.
"pin" is the point of the hazard itself. "overlay" is where the main product would be fitted in the same image, so we can draw it on the photo: x and y are its centre and w its width, all from 0 to 1 of the image; angle in degrees (0 = horizontal, 90 = vertical). Put grab bars on a wall surface next to the toilet or bathing area, mats on the floor, night lights low on a wall near the path, rails along the stairs or wall, ramps on the threshold. Use null for overlay if the product cannot be placed sensibly in that image or the finding has no product. Only these products can be drawn: ${OVERLAY_IDS.join(", ")}.`;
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
function cleanOverlay(o: any): Finding["overlay"] {
  if (!o || !OVERLAY_IDS.includes(String(o.productId))) return null;
  const x = clamp01(o.x), y = clamp01(o.y), w = clamp01(o.w);
  if (x == null || y == null || w == null) return null;
  const angle = typeof o.angle === "number" && isFinite(o.angle) ? Math.max(-90, Math.min(90, o.angle)) : 0;
  return { productId: String(o.productId), x, y, w: Math.max(0.05, Math.min(0.9, w)), angle };
}

const clamp01 = (n: any) => (typeof n === "number" && isFinite(n) ? Math.min(1, Math.max(0, n)) : null);

export async function analyseRoom(a: Audit, room: Room, cat: Catalog, lessons: Lesson[] = []): Promise<Pick<Room, "findings" | "goodPoints" | "aiNote" | "freeTips"> & { usage?: CallUsage }> {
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
          productIds: ["grab-toilet"],
          evidence: "Demo only.",
          confidence: "check",
          overlay: m ? { productId: "grab-toilet", x: 0.62, y: 0.5, w: 0.28, angle: 0 } : null,
          source: "ai",
        },
      ],
      goodPoints: [],
      aiNote: "Demo mode: no AI key set.",
      freeTips: ["Keep a torch by the bed until night lights are fitted."],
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
    max_tokens: 4000,
    messages: [{ role: "user", content: blocks }],
  });
  const text = res.content.map((b: any) => (b.type === "text" ? b.text : "")).join("");
  const out = parseJSON<any>(text);
  const ids = new Set(cat.products.map((p) => p.id));
  const conf = (c: any): Finding["confidence"] => (c === "seen" || c === "likely" || c === "check" ? c : "likely");
  const findings: Finding[] = (Array.isArray(out.findings) ? out.findings : []).filter((x: any) => String(x?.evidence || "").trim().length > 3 || x?.confidence === "check").slice(0, 8).map((x: any) => {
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
      evidence: String(x.evidence || "").slice(0, 300),
      confidence: conf(x.confidence),
      overlay: m ? cleanOverlay(x.overlay) : null,
      source: "ai",
      aiTitle: String(x.title || "Hazard").slice(0, 140),
      aiSeverity: sevOk(x.severity),
    };
  });
  for (const f of findings) if (f.confidence === "check" && f.severity === "high") f.severity = "medium";
  const tips = (Array.isArray(out.findings) ? out.findings : []).map((x: any) => String(x?.freeTip || "").trim()).filter(Boolean);
  return {
    findings: [...keep, ...findings],
    freeTips: Array.from(new Set(tips)).slice(0, 4) as string[],
    goodPoints: (Array.isArray(out.goodPoints) ? out.goodPoints : []).map(String).slice(0, 6),
    aiNote: String(out.note || "").slice(0, 600),
    usage: usageOf(res),
  };
}

export async function summarise(a: Audit): Promise<Omit<Summary, "generatedAt"> & { usage?: CallUsage }> {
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
      freeTips: Array.from(new Set(a.rooms.flatMap((r) => r.freeTips || []))).slice(0, 3),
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

Daily life (from the conversation with the family; this does NOT change the fall-risk rating):
${readLife(a).filter((r) => r.level && r.level !== "ok").map((r) => `- ${r.def.label}: ${LEVEL_LABEL[r.level!]}${r.noticed.length ? " (" + r.noticed.join("; ") + ")" : ""}`).join("\n") || "- nothing notable or not asked"}

No-cost tips suggested room by room:
${a.rooms.flatMap((r) => r.freeTips || []).map((t) => "- " + t).join("\n") || "- none"}

Reply with only this JSON:
{"overall":"high|medium|low","headline":"two short sentences for the family: the overall picture and the single most important thing to do","topActions":["up to 5 actions in priority order, each one sentence, naming the room and the ParentsEase solution"],"freeTips":["up to 3 no-cost things the family can do today, one sentence each"],"needsInPersonOT":true,"inPersonReason":"one sentence, or empty"}
Base everything only on the hazards listed above; do not add new ones. topActions are about home safety; you may add one last action about daily life only if an area above "Needs help".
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
      freeTips: (Array.isArray(o.freeTips) ? o.freeTips : []).map(String).slice(0, 3),
      usage: usageOf(res),
    };
  } catch {
    return fallback();
  }
}
