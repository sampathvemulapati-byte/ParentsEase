// "Daily life" part of the home visit: what the family needs beyond safety fittings.
// Each area is a short conversation the field assistant has with the parent and family.
// Answers feed three things: the OT review, the family report (with ParentsEase services),
// and the owner dashboard (which services families want, and what they would pay).
import type { LifeArea, LifeAtHome } from "./types";

export type NeedLevel = "ok" | "watch" | "help";

export interface YNQuestion {
  id: string;
  kind: "yn";
  q: string; // what the field assistant asks, in plain words
  noticed: string; // how it reads in the family report when the answer is Yes
  strong?: boolean; // a single Yes means "needs help"
}
export interface ScaleQuestion {
  id: string;
  kind: "scale";
  q: string;
  options: { label: string; value: number }[];
}
export type Question = YNQuestion | ScaleQuestion;

export interface ServiceDef {
  id: string;
  name: string;
  unit: "month" | "visit";
  note: string;
}

export interface AreaDef {
  key: string;
  label: string;
  short: string; // dashboard label
  intro: string; // instruction for the field assistant
  who?: { q: string; options: string[] };
  questions: Question[];
  services: string[]; // ServiceDef ids
  productIds?: string[]; // catalogue products that also help
  watchMeans: string; // report line when the level is "watch"
  helpMeans: string; // report line when the level is "help"
}

export const SERVICES: ServiceDef[] = [
  { id: "meals", name: "Elder-friendly hot meals (lunch and dinner)", unit: "month", note: "Soft, low-salt or diabetic menus from a ParentsEase kitchen partner" },
  { id: "diet-plan", name: "Diet plan by a dietitian", unit: "visit", note: "One home consult and a written weekly menu" },
  { id: "deep-clean", name: "Weekly elder-safe home cleaning", unit: "month", note: "Non-slip floor care, no harsh fumes, nothing moved out of reach" },
  { id: "disinfect", name: "Disinfectant cleaning", unit: "visit", note: "Bathroom, bedroom and touch points; after a hospital stay or in the monsoon" },
  { id: "linen", name: "Weekly bedsheet change and laundry", unit: "month", note: "Fresh sheets, pickup and drop of clothes" },
  { id: "meds-check", name: "Weekly medicine check and refills", unit: "month", note: "Pill box filled, missed doses tracked, refills delivered" },
  { id: "companion", name: "Weekly companion visit", unit: "month", note: "Conversation and a mood-lifting activity, with a note to the family" },
  { id: "counsellor", name: "Counsellor sessions", unit: "visit", note: "Geriatric counsellor at home or by video" },
  { id: "memory-check", name: "Memory check referral", unit: "visit", note: "Referred to a geriatrician or memory clinic" },
  { id: "errands", name: "Companion for hospital visits and errands", unit: "visit", note: "Doctor visits, bank, shopping, airport drops" },
  { id: "tech-help", name: "Phone, UPI and video-call help", unit: "visit", note: "Set up and teach, at home" },
  { id: "caregiver", name: "Trained caregiver visits", unit: "month", note: "Help with bathing, dressing and moving, on set days" },
];

const UCLA = [
  { label: "Hardly ever", value: 1 },
  { label: "Some of the time", value: 2 },
  { label: "Often", value: 3 },
];
const PHQ = [
  { label: "Not at all", value: 0 },
  { label: "Several days", value: 1 },
  { label: "More than half the days", value: 2 },
  { label: "Nearly every day", value: 3 },
];

export const AREAS: AreaDef[] = [
  {
    key: "food",
    label: "Food and meals",
    short: "Food",
    intro: "Ask who cooks and what they ate yesterday. Look in the kitchen and fridge if the family is comfortable.",
    who: { q: "Who cooks most days?", options: ["Parent", "Spouse", "Cook or maid", "Tiffin or ordered", "Family member"] },
    questions: [
      { id: "skips", kind: "yn", q: "Skips meals, or eats less than two proper meals on some days?", noticed: "Misses meals or eats less on some days" },
      { id: "weight", kind: "yn", q: "Lost weight in the last 3 months without trying (clothes loose)?", noticed: "Has lost weight without trying", strong: true },
      { id: "chew", kind: "yn", q: "Trouble chewing or swallowing, or loose dentures?", noticed: "Finds chewing or swallowing hard" },
      { id: "diet", kind: "yn", q: "On a special diet (diabetic, low-salt, soft) that is hard to keep to?", noticed: "Finds a special diet hard to keep to" },
      { id: "stale", kind: "yn", q: "You see stale or expired food, or an almost empty fridge?", noticed: "Old food or very little fresh food at home" },
      { id: "cooking", kind: "yn", q: "Cooking has become tiring or unsafe for them (gas, standing long)?", noticed: "Cooking has become tiring or unsafe" },
    ],
    services: ["meals", "diet-plan"],
    watchMeans: "Keep an eye on meals.",
    helpMeans: "Regular, suitable meals would help.",
  },
  {
    key: "cleaning",
    label: "Cleaning and hygiene",
    short: "Cleaning",
    intro: "Look at floors, the bathroom and corners. Ask how often the home is cleaned properly.",
    who: { q: "Who cleans the home?", options: ["Maid daily", "Maid some days", "Parent", "Family member", "Nobody regularly"] },
    questions: [
      { id: "dusty", kind: "yn", q: "Home is visibly dusty, cluttered or unswept?", noticed: "The home needs more regular cleaning" },
      { id: "mould", kind: "yn", q: "Bathroom has slime, mould, or a bad smell?", noticed: "Bathroom has slime or mould, which also makes the floor slippery", strong: true },
      { id: "bend", kind: "yn", q: "Parent bends, kneels or climbs to clean things themselves?", noticed: "Bends, kneels or climbs to clean" },
      { id: "pests", kind: "yn", q: "Cockroaches, rats or many mosquitoes seen?", noticed: "Pests seen at home" },
    ],
    services: ["deep-clean"],
    watchMeans: "Some cleaning help would make the home safer.",
    helpMeans: "Regular, elder-safe cleaning is needed.",
  },
  {
    key: "disinfect",
    label: "Disinfection and infection risk",
    short: "Disinfection",
    intro: "Ask about recent hospital stays and infections. No need to look at wounds.",
    questions: [
      { id: "discharge", kind: "yn", q: "Came home from hospital in the last 2 months?", noticed: "Recently home from hospital", strong: true },
      { id: "infections", kind: "yn", q: "Gets infections often (urine, chest, skin)?", noticed: "Gets infections often", strong: true },
      { id: "bedbound", kind: "yn", q: "Someone at home is bedridden, has a catheter, a wound, or uses diapers?", noticed: "Someone at home needs extra hygiene care", strong: true },
      { id: "damp", kind: "yn", q: "Damp walls or water leaks?", noticed: "Damp walls or leaks" },
    ],
    services: ["disinfect"],
    watchMeans: "Worth a disinfectant clean in the monsoon.",
    helpMeans: "A disinfectant clean would lower the infection risk.",
  },
  {
    key: "laundry",
    label: "Laundry and bedsheets",
    short: "Laundry",
    intro: "Look at the parent's bed. Ask how clothes are washed and dried.",
    who: { q: "Who does the laundry?", options: ["Parent", "Maid", "Family member", "Sent out"] },
    questions: [
      { id: "sheets", kind: "yn", q: "Bedsheets changed less than once a week?", noticed: "Bedsheets are not changed every week" },
      { id: "wetting", kind: "yn", q: "Any leaking of urine or bed-wetting?", noticed: "Bedding gets soiled at times", strong: true },
      { id: "drying", kind: "yn", q: "Parent carries wet clothes up stairs or reaches high to dry them?", noticed: "Carries wet clothes up stairs or reaches high to dry them" },
    ],
    services: ["linen"],
    watchMeans: "Help with bedsheets would make life easier.",
    helpMeans: "A weekly bedsheet and laundry service is needed.",
  },
  {
    key: "medicines",
    label: "Medicines",
    short: "Medicines",
    intro: "Ask to see the medicines. Count how many they take each day.",
    who: { q: "Who manages the medicines?", options: ["Parent", "Spouse", "Family member", "Nobody checks"] },
    questions: [
      { id: "many", kind: "yn", q: "Takes 4 or more different medicines a day?", noticed: "Takes 4 or more medicines a day" },
      { id: "misses", kind: "yn", q: "Misses doses or mixes them up?", noticed: "Misses or mixes up doses", strong: true },
      { id: "expired", kind: "yn", q: "Expired or loose strips you can't identify?", noticed: "Expired or unlabelled medicines at home" },
      { id: "refill", kind: "yn", q: "Runs out before the refill comes?", noticed: "Runs out of medicines before refills" },
    ],
    services: ["meds-check"],
    productIds: ["pill-box"],
    watchMeans: "A pill box and a weekly check would help.",
    helpMeans: "Medicines need a weekly check.",
  },
  {
    key: "mood",
    label: "Mood, memory and company",
    short: "Mood and company",
    intro: "Ask the parent gently, ideally alone for two minutes. Read each question as written and tap their answer. This is a screening, not a diagnosis.",
    questions: [
      { id: "u1", kind: "scale", q: "How often do you feel you lack companionship?", options: UCLA },
      { id: "u2", kind: "scale", q: "How often do you feel left out?", options: UCLA },
      { id: "u3", kind: "scale", q: "How often do you feel isolated from others?", options: UCLA },
      { id: "p1", kind: "scale", q: "Over the last two weeks, how often have you had little interest or pleasure in doing things?", options: PHQ },
      { id: "p2", kind: "scale", q: "Over the last two weeks, how often have you felt down, depressed or hopeless?", options: PHQ },
      { id: "memory", kind: "yn", q: "Family notices more forgetting lately (repeating questions, losing the way)?", noticed: "Family has noticed more forgetting" },
      { id: "alone", kind: "yn", q: "Alone most of the day, or meets no one outside home in a week?", noticed: "Spends most days alone" },
    ],
    services: ["companion", "counsellor", "memory-check"],
    watchMeans: "Some regular company would lift the day.",
    helpMeans: "We suggest a conversation with a counsellor and regular company.",
  },
  {
    key: "errands",
    label: "Errands, outings and phone",
    short: "Errands",
    intro: "Ask how they get to the doctor, bank and shops, and whether they use UPI and video calls.",
    who: { q: "Who takes them out?", options: ["Goes alone", "Spouse", "Family member", "Driver or helper", "Nobody"] },
    questions: [
      { id: "doctor", kind: "yn", q: "Has missed or delayed a doctor visit because no one could go with them?", noticed: "Has missed doctor visits for want of company", strong: true },
      { id: "shops", kind: "yn", q: "Can't go out alone for shopping or the bank?", noticed: "Can't go out alone for shopping or the bank" },
      { id: "phone", kind: "yn", q: "Struggles with the phone, UPI or video calls?", noticed: "Finds the phone, UPI or video calls hard" },
    ],
    services: ["errands", "tech-help"],
    watchMeans: "Occasional help with outings or the phone would help.",
    helpMeans: "A companion for doctor visits and errands is needed.",
  },
  {
    key: "care",
    label: "Personal care",
    short: "Personal care",
    intro: "Ask the family privately if that is easier. Be gentle.",
    who: { q: "Who helps with bathing and dressing?", options: ["Manages alone", "Spouse", "Family member", "Paid attendant"] },
    questions: [
      { id: "bath", kind: "yn", q: "Needs help to bathe?", noticed: "Needs help to bathe", strong: true },
      { id: "dress", kind: "yn", q: "Needs help to dress or use the toilet?", noticed: "Needs help to dress or use the toilet", strong: true },
      { id: "carer-tired", kind: "yn", q: "The person who helps is tired or unwell themselves?", noticed: "The person who helps is stretched" },
    ],
    services: ["caregiver"],
    watchMeans: "A caregiver visit now and then would give the family a break.",
    helpMeans: "Trained caregiver visits are needed.",
  },
];

export const areaDef = (key: string) => AREAS.find((x) => x.key === key);

export function emptyArea(): LifeArea {
  return { answers: {}, who: "", interest: "", pay: null, notes: "" };
}

export function emptyLife(): LifeAtHome {
  return { areas: Object.fromEntries(AREAS.map((a) => [a.key, emptyArea()])), urgent: false };
}

export function lifeOf(a: { life?: LifeAtHome }): LifeAtHome {
  const base = emptyLife();
  const l = a.life;
  if (!l) return base;
  for (const k of Object.keys(base.areas)) base.areas[k] = { ...base.areas[k], ...(l.areas?.[k] || {}) };
  base.urgent = !!l.urgent;
  return base;
}

export function moodScores(ans: LifeArea["answers"]) {
  const n = (k: string) => (typeof ans[k] === "number" ? (ans[k] as number) : null);
  const u = [n("u1"), n("u2"), n("u3")];
  const p = [n("p1"), n("p2")];
  return {
    ucla: u.every((x) => x != null) ? (u as number[]).reduce((s, x) => s + x, 0) : null, // 3-9, 6+ = lonely
    phq2: p.every((x) => x != null) ? (p as number[]).reduce((s, x) => s + x, 0) : null, // 0-6, 3+ = positive screen
  };
}

export function answered(def: AreaDef, ans: LifeArea) {
  return def.questions.filter((q) => ans.answers[q.id] !== undefined && ans.answers[q.id] !== null).length;
}

export interface AreaRead {
  def: AreaDef;
  ans: LifeArea;
  level: NeedLevel | null; // null = not asked yet
  noticed: string[];
  detail?: string; // for OT/owner (scores)
}

export function readArea(def: AreaDef, ans: LifeArea): AreaRead {
  const done = answered(def, ans);
  if (!done) return { def, ans, level: null, noticed: [] };
  const yes = def.questions.filter((q): q is YNQuestion => q.kind === "yn" && ans.answers[q.id] === true);
  const noticed = yes.map((q) => q.noticed);
  let level: NeedLevel = yes.some((q) => q.strong) || yes.length >= 2 ? "help" : yes.length === 1 ? "watch" : "ok";
  let detail: string | undefined;
  if (def.key === "mood") {
    const s = moodScores(ans.answers);
    const parts: string[] = [];
    if (s.ucla != null) {
      parts.push(`Loneliness (UCLA-3) ${s.ucla}/9${s.ucla >= 6 ? ", lonely" : ""}`);
      if (s.ucla >= 6) { noticed.unshift("Often feels lonely or left out"); level = level === "ok" ? "watch" : level; }
      if (s.ucla >= 8) level = "help";
    }
    if (s.phq2 != null) {
      parts.push(`Low mood (PHQ-2) ${s.phq2}/6${s.phq2 >= 3 ? ", positive screen" : ""}`);
      if (s.phq2 >= 3) { noticed.unshift("Has been feeling low on many days"); level = "help"; }
    }
    detail = parts.join(" · ") || undefined;
  }
  return { def, ans, level, noticed, detail };
}

export function readLife(a: { life?: LifeAtHome }): AreaRead[] {
  const l = lifeOf(a);
  return AREAS.map((d) => readArea(d, l.areas[d.key]));
}

// Which services to suggest for an area, given what was noticed.
export function servicesFor(r: AreaRead): string[] {
  if (r.def.key === "mood") {
    const s = moodScores(r.ans.answers);
    const out: string[] = [];
    if (s.phq2 != null && s.phq2 >= 3) out.push("counsellor");
    if ((s.ucla != null && s.ucla >= 6) || r.ans.answers.alone === true || out.length) out.push("companion");
    if (r.ans.answers.memory === true) out.push("memory-check");
    return out.length ? out : ["companion"];
  }
  if (r.def.key === "food") return r.ans.answers.weight === true || r.ans.answers.diet === true || r.ans.answers.chew === true ? ["meals", "diet-plan"] : ["meals"];
  if (r.def.key === "errands") return r.ans.answers.phone === true && r.noticed.length === 1 ? ["tech-help"] : r.ans.answers.phone === true ? ["errands", "tech-help"] : ["errands"];
  return r.def.services;
}

export const LEVEL_LABEL: Record<NeedLevel, string> = { ok: "Fine", watch: "Keep an eye", help: "Needs help" };
export const INTEREST_LABEL: Record<string, string> = { now: "Wants it now", later: "Maybe later", no: "Not needed", "": "Not asked" };

// Shown to the family unless the OT unticks it; areas the family said they don't need start unticked.
export function shownInReport(r: AreaRead) {
  if (r.level !== "help" && r.level !== "watch") return false;
  if (r.ans.hiddenInReport === true) return false;
  if (r.ans.hiddenInReport === false) return true;
  return r.ans.interest !== "no";
}
