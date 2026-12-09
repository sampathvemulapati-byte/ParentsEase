// India home knowledge base. The AI reads the relevant parts before every room.
// Sources (Dec 2026 research):
// - Bathroom hazards among older adults in western India (Ahmedabad, n=198 homes):
//   slippery floor 91.9%, high door threshold 53.5%, no non-skid mat 99.5%, no grab bars 97%,
//   inadequate bathroom lighting 94.4%, inadequate pathway lighting 91.4%, unsafe hot water 89.9%,
//   unsafe seating surface 55.6%, no light switch at entrance 53%, cluttered pathway 39.4%.
// - Rural Pondicherry home survey (570 homes): latrine outside the house 63.4%, Indian-type 86.2%,
//   no support in latrine 94.3% and in bathroom 96.8%; cement floors most common; ~60% unstable furniture.
// - Kerala homes of older people admitted after falls: plastic chairs the most common hazard,
//   thresholds at every door in old houses, 2-4 uneven steps without handrails, bathrooms outside and at a
//   different level, mossy cement in monsoon, polished marble/tile slippery, dark rooms and walkways.
// - LASI (Longitudinal Ageing Study in India): poor housing quality, dampness, no separate kitchen or
//   bedroom, poor sanitation and no electricity are each linked to more falls.
// - Falls in Indian older adults: most occur at home and in the bathroom; in Chandigarh ~75% happened
//   during personal hygiene (toileting, bathing).
// - India's Harmonised Guidelines and Standards for Universal Accessibility (MoHUA, 2021); NBC 2016.

export const HOME_TYPES: { key: string; label: string; notes: string }[] = [
  {
    key: "apartment-new",
    label: "Apartment in a newer complex (with lift)",
    notes:
      "Usually Western WC with a health faucet, an all-wet bathroom with one floor drain, a 75-100 mm kerb (bund) around the shower or a sunken bathroom step at the door, glossy vitrified tiles in halls, a bathroom door that may open inwards. Society rules may limit drilling or moving drains, so prefer clamp-on or floor-standing aids where drilling is not allowed.",
  },
  {
    key: "apartment-old",
    label: "Older apartment or walk-up (no lift)",
    notes:
      "Common in DDA and 1970s-90s blocks, Mumbai older buildings and walk-ups in Pune and Kolkata. Several flights of shared stairs with worn edges and weak or one-sided railings, dark landings, power cuts, old lifts that may stop short of the floor. Bathrooms may still have an Indian or Anglo-Indian pan, a raised step at the door, and cement or mosaic floors.",
  },
  {
    key: "builder-floor",
    label: "Builder floor (one flat per floor)",
    notes:
      "Typical in Delhi NCR, Pune and Kolkata. Steep, narrow internal stairs, often polished granite or marble with no contrast at step edges and rails on one side only; usually no lift. Bedrooms may be on a different floor from the kitchen. Bathrooms mostly Western WC with health faucet.",
  },
  {
    key: "house-old",
    label: "Independent house, older",
    notes:
      "Thresholds (dehleez) at every door, 2-4 uneven entrance steps often without rails, separate bath and toilet rooms, sometimes outside the main building and at a different level, Indian squat pan common, cement or red-oxide floors that get mossy in monsoon, dark rooms and corridors, plastic chairs, a well, courtyard or terrace stairs without railings.",
  },
  {
    key: "house-new",
    label: "Independent house or villa, newer",
    notes:
      "Internal staircase with polished granite or marble treads, bedrooms upstairs, large slippery floors in halls, Western WCs, kerbed shower areas, glass partitions. Long distances at night from bedroom to toilet in larger homes.",
  },
  {
    key: "rural",
    label: "Village or semi-urban home",
    notes:
      "Latrine often outside the house with an Indian pan and no support, cement or mud floors, uneven yard and mossy paths, no piped water so water is carried in buckets, poor lighting and power cuts, low cots, cooking on a floor-level stove.",
  },
];

export const TOILET_TYPES: { key: string; label: string; notes: string }[] = [
  {
    key: "indian",
    label: "Indian / Orissa squat pan",
    notes:
      "Set flush with the floor with ribbed footrests; the user squats fully and has to rise from deep knee bend. Very hard with knee arthritis, weak legs or poor balance. People commonly pull on the tap or wall pipe to get up. Glazed footrests and the surrounding floor are slippery when wet. Options: a commode chair or toilet frame over the pan, a grab bar beside it, or converting to a Western WC.",
  },
  {
    key: "anglo",
    label: "Anglo-Indian (squat pan with raised rim)",
    notes:
      "A hybrid that can be squatted on or sat on, but the seat is usually lower than a Western WC and has no lid or seat ring in many homes, so sitting down and standing up are hard; people may stand on the rim, which is dangerous.",
  },
  {
    key: "western",
    label: "Western WC (floor-mounted)",
    notes:
      "Check seat height (too low makes standing hard), a wet seat from the health faucet, the health faucet hose lying on the floor as a trip hazard, and whether the person holds the washbasin, towel rod or flush pipe to stand up.",
  },
  {
    key: "wallhung",
    label: "Wall-hung WC",
    notes:
      "Often fitted lower for looks; check seat height. Do not recommend a grab bar on a wall unless it is solid masonry.",
  },
];

// India-specific checks per room, appended to the general room checks.
export const ROOM_INDIA: Record<string, string> = {
  entrance:
    "Teak or granite dehleez threshold at the main door, raised weather sill, shoe racks and footwear on the floor at the door, cloth doormats without rubber backing, outside steps without rails, mossy or wet cement in monsoon, gate latches, a step down into a sunken sit-out.",
  living:
    "Polished marble, granite or glossy vitrified tiles; loose dhurries and doormats (loose mats were found in most homes of fallers in Delhi); plastic chairs that slide back; low diwans and floor seating; glass-top centre tables; swings (jhula); extension boards and TV wires across paths; switches far from where the person sits.",
  bedroom:
    "Bed height (feet should rest flat on the floor when seated; about 18 inches with mattress is a common guide), very soft mattresses, low cots or charpai, mosquito nets that tangle, switch far from the bed (a common hazard in Delhi homes of fallers), no night light on the route to the toilet, almirah top shelves needing a stool, clutter and suitcases under or around the bed, a step between bedroom and bathroom.",
  bathroom:
    "All-wet floor with one drain and no dry zone; floor wet for hours after bathing; bucket-and-mug bathing on a low plastic stool (patla); heavy buckets; kerb or bund around the shower area (often 75-100 mm) and a raised threshold or step at the door (high threshold in about half of Ahmedabad bathrooms); no grab bars (97% in Ahmedabad); people using the tap, washbasin, towel rod or pipe as support; glossy tiles; poor lighting (94% in Ahmedabad) and the light switch outside the door; geyser switch out of reach and hot water scald risk; health faucet hose on the floor; door that opens inwards or locks from inside; no exhaust fan so the floor stays wet; separate toilet and bath rooms; bathroom outside the house or at a different level.",
  kitchen:
    "Daily items on high shelves needing a stool; countertops too high for older users; cooking or chopping while sitting on the floor and getting up; wet floor at the sink; gas cylinder handling; heavy steel vessels; poor light over the stove; no place to sit while cooking.",
  stairs:
    "Handrail missing or only one side; uneven riser heights; polished granite or marble treads with no contrasting edge; worn steps; things kept on stairs; dark landings and switch only at one end; steep terrace stairs without rails; shared building stairs in walk-ups; mossy outdoor steps in monsoon.",
  puja:
    "Sitting or kneeling on the floor and rising without support; ghee or oil spills on the floor; lit diyas and agarbatti near curtains, clothes or a saree pallu; a raised step into the puja room; very low or very high shelves.",
  balcony:
    "Wet utility floor from washing; clotheslines too high needing a stool; a step down to the balcony; pots, pipes and the washing machine in the path; moss; low parapets or grills.",
};

export function homeTypeNotes(key: string) {
  return HOME_TYPES.find((h) => h.key === key || h.label === key)?.notes || "";
}

export function toiletNotes(keys: string[]) {
  return TOILET_TYPES.filter((t) => keys.includes(t.key))
    .map((t) => `${t.label}: ${t.notes}`)
    .join("\n");
}

export const EVIDENCE_LINE =
  "Indian evidence to keep in mind: the bathroom is the most unsafe room in Indian homes; in an Ahmedabad study 92% of bathrooms had slippery floors, 97% had no grab bars and 94% had poor lighting; in rural Pondicherry 86% of latrines were Indian-style and 63% were outside the house, nearly all without any support; in Kerala homes of people who fell, plastic chairs, door thresholds, uneven steps without rails and mossy surfaces were common.";
