// What the field assistant should photograph in each room, in order.
// Each shot becomes the photo's caption, so the AI knows what it is looking at.
export type Shot = { title: string; tip: string };

export const SHOTS: Record<string, Shot[]> = {
  entrance: [
    { title: "Main door from outside", tip: "Stand back so the door, the threshold and any steps are all in the picture." },
    { title: "Threshold from the side", tip: "Crouch low beside the door so the height of the threshold shows." },
    { title: "Outside steps and rail", tip: "Show every step and whether there is something to hold." },
    { title: "Footwear area", tip: "Where shoes and chappals are kept and taken off." },
  ],
  living: [
    { title: "Whole room from the door", tip: "Stand in the doorway and hold the phone level." },
    { title: "Where the parent sits", tip: "Their usual chair or sofa, with the floor in front of it." },
    { title: "Walking path and floor", tip: "The route they walk most, with any mats, rugs or wires." },
    { title: "Switches and wires", tip: "Light switches, extension boards and cables near the floor." },
  ],
  bedroom: [
    { title: "Whole room from the door", tip: "Stand in the doorway and hold the phone level." },
    { title: "Side of the bed they get out of", tip: "Show the bed height and the floor beside it." },
    { title: "Route from bed to toilet", tip: "Stand at the bed and point the phone toward the toilet door." },
    { title: "Light switch and night light", tip: "Can they reach a light from the bed?" },
  ],
  bathroom: [
    { title: "Whole bathroom from the door", tip: "Include the door step or threshold at the bottom of the picture." },
    { title: "Toilet with the walls beside it", tip: "Show both sides of the toilet and anything they hold to get up." },
    { title: "Bathing area", tip: "Stool, bucket, taps, shower and the geyser switch." },
    { title: "Floor near the drain", tip: "Point down at the floor where it stays wet." },
    { title: "Door threshold from the side", tip: "Crouch low so the height of the step shows." },
  ],
  kitchen: [
    { title: "Whole kitchen from the door", tip: "Stand in the doorway and hold the phone level." },
    { title: "Shelves they use every day", tip: "Show how high the daily items are kept." },
    { title: "Floor at the sink", tip: "Where water and oil spill." },
    { title: "Stove and gas cylinder", tip: "Show the knobs, lighter and the cylinder." },
  ],
  stairs: [
    { title: "Stairs from the bottom", tip: "Show every step and both sides." },
    { title: "Stairs from the top", tip: "This is the view when coming down." },
    { title: "Handrail", tip: "Show where it starts and ends, and whether it is firm." },
    { title: "Step edges close up", tip: "Can you see where each step ends?" },
  ],
  puja: [
    { title: "Whole prayer area", tip: "Include the floor and the shelves." },
    { title: "Where they sit or kneel", tip: "Is there anything to hold while getting up?" },
    { title: "Lamps near cloth", tip: "Diyas and agarbatti next to curtains, clothes or flowers." },
  ],
  balcony: [
    { title: "Door step to the balcony", tip: "Crouch low so any step down shows." },
    { title: "Floor and washing area", tip: "Where it gets wet and slippery." },
    { title: "Clothesline", tip: "Show how high they have to reach." },
  ],
  other: [
    { title: "Whole room from the door", tip: "Stand in the doorway and hold the phone level." },
    { title: "Floor and walking path", tip: "Mats, wires, steps or anything in the way." },
    { title: "Anything they hold for support", tip: "Furniture, taps or rails they lean on." },
  ],
};

export function shotsFor(roomKey: string) {
  const base = roomKey.startsWith("custom-") ? "other" : roomKey.replace(/-\d+$/, "");
  return SHOTS[base] || SHOTS.other;
}

export function figureKey(roomKey: string) {
  const base = roomKey.replace(/-\d+$/, "");
  if (SHOTS[base] && base !== "other") return base;
  if (/bath|toilet|wc/i.test(roomKey)) return "bathroom";
  if (/bed/i.test(roomKey)) return "bedroom";
  return "other";
}
