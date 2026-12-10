import type { Audit, Catalog, Kit, Mobility, Room, Severity } from "./types";

// Rooms of a typical Indian home, in the order a field expert walks them.
// `look` is what the expert should capture; `checks` steers the AI.
export const ROOM_PRESETS: { key: string; label: string; look: string; checks: string }[] = [
  {
    key: "entrance",
    label: "Entrance and steps",
    look: "Main door, threshold, outside steps, footwear area, lighting at the door at night.",
    checks:
      "raised thresholds, uneven or broken steps, no handrail at steps, footwear and doormats in the walkway, wet or mossy outside tiles, dark entrance, gate latch reach",
  },
  {
    key: "living",
    label: "Living room",
    look: "Walking paths, seating height, rugs, wires, light switches, phone and TV remote reach.",
    checks:
      "loose rugs or dhurries, trailing wires and extension boards, low or soft sofas that are hard to rise from, glass or low tables in the path, clutter, poor lighting, switches far from seating, slippery polished marble or vitrified tiles",
  },
  {
    key: "bedroom",
    label: "Parent's bedroom",
    look: "Bed height and both sides, path from bed to bathroom, night light, what is within reach of the bed.",
    checks:
      "bed too high or too low, no support to stand up, mosquito net or bedsheets that can tangle, path to bathroom blocked or dark at night, no night light, no phone or SOS within reach, medicines stored out of reach, things kept under the bed",
  },
  {
    key: "bathroom",
    label: "Bathroom and toilet",
    look: "Toilet (Indian or Western), floor, bathing area, bucket and stool, grab points, door, step at the entrance, geyser switch.",
    checks:
      "wet slippery floor with no separate dry area, Indian squat toilet that is hard for knees and balance, no grab bar beside the toilet or bathing area, people holding the tap, washbasin or towel rod for support, low plastic stool (patla) used for bathing, heavy water buckets, step or raised threshold at the door, door that opens inward or locks from inside, soap and oil spills, poor lighting, geyser switch outside or out of reach, no anti-skid surface",
  },
  {
    key: "kitchen",
    label: "Kitchen",
    look: "Floor, items on high shelves, gas stove and cylinder, what is used daily and where it sits.",
    checks:
      "daily-use items on high shelves needing a stool or climbing, wet or oily floor, gas knobs and lighter, heavy vessels, poor lighting over the stove, no place to sit while cooking",
  },
  {
    key: "stairs",
    label: "Stairs and corridors",
    look: "Every staircase and corridor: handrails on both sides, step edges, lighting at top and bottom.",
    checks:
      "no handrail or only one side, unequal step heights, worn or polished step edges without contrast, items kept on stairs, dark landings, light switch only at one end",
  },
  {
    key: "puja",
    label: "Puja room or prayer area",
    look: "How the parent sits or kneels, lamp and diya position, oil on the floor, shelf height.",
    checks:
      "sitting on the floor and getting up without support, kneeling, oil or ghee spills, lit diyas near cloth, low or high shelves, a step into the room",
  },
  {
    key: "balcony",
    label: "Balcony and utility",
    look: "Washing area, clothesline height, floor, plants, water drainage.",
    checks:
      "wet utility floor, high clotheslines that need reaching or a stool, pots and pipes in the path, moss, low railings",
  },
];

export function presetFor(key: string) {
  return ROOM_PRESETS.find((r) => r.key === key);
}

export function emptyRoom(key: string, label?: string): Room {
  return {
    key,
    label: label || presetFor(key)?.label || key,
    notes: "",
    media: [],
    videos: [],
    findings: [],
    goodPoints: [],
  };
}

export function emptyMobility(): Mobility {
  return {
    tugSeconds: null,
    tugWithAid: false,
    chairStands: null,
    usedArms: false,
    fellLastYear: null,
    feelsUnsteady: null,
    worriesAboutFalling: null,
    walkingAid: "",
    vision: "",
    notes: "",
  };
}

// CDC STEADI 30-Second Chair Stand: below-average scores by age band (men / women).
const CHAIR_BELOW: [number, number, number, number][] = [
  [60, 64, 14, 12],
  [65, 69, 12, 11],
  [70, 74, 12, 10],
  [75, 79, 11, 10],
  [80, 84, 10, 9],
  [85, 89, 8, 8],
  [90, 94, 7, 4],
];

export function chairStandCutoff(age: number | null, sex: string): number | null {
  if (!age || age < 60) return null;
  const band = CHAIR_BELOW.find(([lo, hi]) => age >= lo && age <= hi) || (age > 94 ? CHAIR_BELOW[6] : null);
  if (!band) return null;
  if (sex === "male") return band[2];
  if (sex === "female") return band[3];
  return Math.min(band[2], band[3]);
}

export interface MobilityRead {
  label: string;
  level: Severity;
  detail: string;
}

export function readMobility(a: Audit): MobilityRead[] {
  const m = a.mobility;
  const out: MobilityRead[] = [];
  if (m.tugSeconds != null) {
    const slow = m.tugSeconds >= 12;
    out.push({
      label: "Timed Up and Go",
      level: slow ? "high" : "low",
      detail: `${m.tugSeconds.toFixed(1)} seconds${m.tugWithAid ? " with a walking aid" : ""}. ${
        slow ? "12 seconds or more points to a higher risk of falling (CDC STEADI)." : "Under the 12-second STEADI cut-off."
      }`,
    });
  }
  if (m.chairStands != null || m.usedArms) {
    const cut = chairStandCutoff(a.elder.age, a.elder.sex);
    const n = m.usedArms ? 0 : m.chairStands ?? 0;
    const below = m.usedArms || (cut != null && n < cut);
    out.push({
      label: "30-second chair stand",
      level: below ? "high" : "low",
      detail: m.usedArms
        ? "Needed arms to stand, so the score is 0. This shows weak leg strength and a risk of falls."
        : `${n} stands in 30 seconds.${
            cut != null ? (below ? ` Below average for this age (under ${cut}).` : ` At or above the ${cut} expected for this age.`) : ""
          }`,
    });
  }
  const yes = [m.fellLastYear && "has fallen in the past year", m.feelsUnsteady && "feels unsteady when standing or walking", m.worriesAboutFalling && "worries about falling"].filter(Boolean) as string[];
  if (m.fellLastYear != null || m.feelsUnsteady != null || m.worriesAboutFalling != null) {
    out.push({
      label: "Three key questions",
      level: yes.length ? "medium" : "low",
      detail: yes.length ? `Said yes to: ${yes.join(", ")}. Any yes means a fall-risk check is advised (CDC STEADI).` : "No to all three.",
    });
  }
  return out;
}

export const SEV_ORDER: Record<Severity, number> = { high: 0, medium: 1, low: 2 };
export const SEV_LABEL: Record<Severity, string> = { high: "High", medium: "Medium", low: "Low" };

export function visibleFindings(a: Audit) {
  return a.rooms.flatMap((r) => r.findings.filter((f) => !f.hidden).map((f) => ({ room: r, f })));
}

export function overallFromCounts(a: Audit): Severity {
  const fs = visibleFindings(a);
  const mob = readMobility(a);
  const highs = fs.filter((x) => x.f.severity === "high").length + mob.filter((m) => m.level === "high").length;
  if (highs >= 2 || (highs >= 1 && a.mobility.fellLastYear)) return "high";
  if (highs >= 1 || fs.filter((x) => x.f.severity === "medium").length >= 3) return "medium";
  return "low";
}

// ParentsEase catalogue. Prices are left blank on purpose: set them in Admin.
export const DEFAULT_CATALOG: Catalog = {
  updatedAt: "",
  products: [
    { id: "grab-toilet", name: "Grab bar beside the toilet", area: "bathroom", price: null, note: "Stainless steel, wall-mounted, installed into solid wall" },
    { id: "grab-bath", name: "Grab bar in the bathing area", area: "bathroom", price: null, note: "Horizontal or L-shaped" },
    { id: "grab-entry", name: "Grab bar at the bathroom door step", area: "bathroom", price: null, note: "Short vertical bar for the step in or out" },
    { id: "shower-chair", name: "Shower chair with backrest", area: "bathroom", price: null, note: "Replaces the low bathing stool" },
    { id: "commode-chair", name: "Commode chair or toilet frame", area: "bathroom", price: null, note: "For Indian squat toilets or low Western seats" },
    { id: "toilet-raiser", name: "Raised toilet seat", area: "bathroom", price: null, note: "For low Western toilets" },
    { id: "anti-skid-tape", name: "Anti-skid floor tape or coating", area: "bathroom", price: null, note: "Wet floors, steps and thresholds" },
    { id: "anti-skid-mat", name: "Anti-skid bath and door mats", area: "bathroom", price: null, note: "Rubber-backed, replaces cloth mats" },
    { id: "handheld-shower", name: "Hand shower so the parent can bathe seated", area: "bathroom", price: null, note: "" },
    { id: "night-light", name: "Motion-sensor night lights", area: "home", price: null, note: "Bed-to-bathroom path, stairs, corridors" },
    { id: "emergency-light", name: "Rechargeable emergency light", area: "home", price: null, note: "For power cuts" },
    { id: "stair-rail", name: "Stair or wall handrail", area: "home", price: null, note: "Second side of stairs, entrance steps, corridors" },
    { id: "bed-rail", name: "Bed assist rail", area: "home", price: null, note: "Support to sit up and stand from bed" },
    { id: "cable-covers", name: "Cable covers and cord clips", area: "home", price: null, note: "Trailing wires in walkways" },
    { id: "rug-grip", name: "Rug grippers or rug removal", area: "home", price: null, note: "" },
    { id: "reacher", name: "Reacher grabber", area: "personal", price: null, note: "Avoids climbing for high shelves" },
    { id: "sos-button", name: "SOS button or pendant", area: "personal", price: null, note: "No installation" },
    { id: "walking-stick", name: "Walking stick (quad or adjustable)", area: "personal", price: null, note: "Height set by the OT" },
    { id: "pill-box", name: "Alarm pill box", area: "personal", price: null, note: "" },
    { id: "threshold-ramp", name: "Threshold ramp or step removal", area: "home", price: null, note: "Bevelled ramp over a raised door threshold, or the step cut level" },
    { id: "lever-handle", name: "Lever door handles and outside-openable lock", area: "bathroom", price: null, note: "So the bathroom can be opened from outside in an emergency" },
    { id: "switch-move", name: "Light switch moved or added within reach", area: "home", price: null, note: "Switch at the bed or at the bathroom door, by our electrician" },
    { id: "toilet-convert", name: "Indian to Western toilet conversion", area: "bathroom", price: null, note: "Supply and fitting by our plumber" },
    { id: "dry-zone", name: "Shower partition or dry-zone kit", area: "bathroom", price: null, note: "Keeps the rest of the bathroom floor dry" },
    { id: "bed-raiser", name: "Bed raisers or a firmer mattress", area: "home", price: null, note: "Sets the bed to a safe sitting height" },
    { id: "kitchen-reorg", name: "Kitchen shelf rearrangement visit", area: "home", price: null, note: "Daily items moved to waist height, by our team" },
    { id: "physio-balance", name: "Balance and strength programme with a physiotherapist", area: "personal", price: null, note: "Home sessions, the best-proven way to cut falls" },
    { id: "ot-visit", name: "In-person OT home visit", area: "personal", price: null, note: "Measurements, fittings and training on site" },
  ],
  kits: [
    { id: "bath-essential", name: "Bathroom Essential", area: "bathroom", productIds: ["grab-toilet", "anti-skid-tape", "anti-skid-mat"], price: null },
    { id: "bath-plus", name: "Bathroom Plus", area: "bathroom", productIds: ["grab-toilet", "grab-bath", "anti-skid-tape", "anti-skid-mat", "shower-chair"], price: null },
    { id: "bath-complete", name: "Bathroom Complete", area: "bathroom", productIds: ["grab-toilet", "grab-bath", "grab-entry", "anti-skid-tape", "anti-skid-mat", "shower-chair", "commode-chair", "toilet-raiser", "handheld-shower"], price: null },
    { id: "home-only", name: "Home Safety (rooms, not bathroom)", area: "home", productIds: ["night-light", "emergency-light", "stair-rail", "bed-rail", "cable-covers", "rug-grip"], price: null },
    { id: "home-bath", name: "Home + Bathroom Complete Setup", area: "both", productIds: ["grab-toilet", "grab-bath", "grab-entry", "anti-skid-tape", "anti-skid-mat", "shower-chair", "commode-chair", "toilet-raiser", "handheld-shower", "night-light", "emergency-light", "stair-rail", "bed-rail", "cable-covers", "rug-grip"], price: null },
  ],
  services: [],
};

export function mergeCatalog(saved: Catalog | null): Catalog {
  if (!saved) return DEFAULT_CATALOG;
  // keep saved prices, pick up any products added to the default list later
  const byId = new Map(saved.products.map((p) => [p.id, p]));
  const products = [...saved.products, ...DEFAULT_CATALOG.products.filter((p) => !byId.has(p.id))];
  const kitIds = new Set(saved.kits.map((k) => k.id));
  const kits = [...saved.kits, ...DEFAULT_CATALOG.kits.filter((k) => !kitIds.has(k.id))];
  return { ...saved, products, kits, services: saved.services || [] };
}

export interface Recommendation {
  kits: Kit[];
  extras: string[]; // product ids not covered by the chosen kits
  needed: string[]; // all product ids the findings call for
}

// Choose the smallest kit(s) that cover what the findings call for.
export function recommend(a: Audit, cat: Catalog): Recommendation {
  const needed = Array.from(new Set(visibleFindings(a).flatMap((x) => x.f.productIds))).filter((id) => cat.products.some((p) => p.id === id));
  const area = (id: string) => cat.products.find((p) => p.id === id)?.area;
  const bathNeed = needed.filter((id) => area(id) === "bathroom");
  const homeNeed = needed.filter((id) => area(id) === "home");
  const kits: Kit[] = [];
  const covers = (k: Kit, ids: string[]) => ids.every((id) => k.productIds.includes(id));
  const bathKits = cat.kits.filter((k) => k.area === "bathroom");
  const homeKit = cat.kits.find((k) => k.area === "home");
  const both = cat.kits.find((k) => k.area === "both");
  const bestBath = bathNeed.length ? bathKits.find((k) => covers(k, bathNeed)) : undefined;
  const bathIsComplete = bestBath && bestBath.id === "bath-complete";
  if (bathNeed.length && homeNeed.length >= 2 && bathIsComplete && both) kits.push(both);
  else {
    if (bestBath) kits.push(bestBath);
    if (homeNeed.length >= 3 && homeKit && covers(homeKit, homeNeed)) kits.push(homeKit);
  }
  const covered = new Set(kits.flatMap((k) => k.productIds));
  const extras = needed.filter((id) => !covered.has(id));
  return { kits, extras, needed };
}

export function inr(n: number | null | undefined) {
  if (n == null || isNaN(n)) return "Price on request";
  return "₹" + Math.round(n).toLocaleString("en-IN");
}

export function auditSummaryOf(a: Audit) {
  return {
    id: a.id,
    elderName: a.elder.name || "Unnamed",
    area: a.home.area,
    status: a.status,
    visitDate: a.visitDate,
    updatedAt: a.updatedAt,
    overall: a.summary?.overall ?? null,
    findings: visibleFindings(a).length,
  };
}
