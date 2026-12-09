// Products that can be drawn onto a photo, with their shape's height as a share of its width.
export const OVERLAY_SHAPES: Record<string, { ratio: number; label: string }> = {
  "grab-toilet": { ratio: 0.2, label: "Grab bar" },
  "grab-bath": { ratio: 0.2, label: "Grab bar" },
  "grab-entry": { ratio: 0.2, label: "Grab bar" },
  "stair-rail": { ratio: 0.08, label: "Handrail" },
  "bed-rail": { ratio: 0.55, label: "Bed rail" },
  "anti-skid-mat": { ratio: 0.55, label: "Anti-skid mat" },
  "anti-skid-tape": { ratio: 0.35, label: "Anti-skid strips" },
  "night-light": { ratio: 1, label: "Night light" },
  "emergency-light": { ratio: 0.5, label: "Emergency light" },
  "shower-chair": { ratio: 1.05, label: "Shower chair" },
  "commode-chair": { ratio: 0.95, label: "Toilet frame" },
  "toilet-raiser": { ratio: 0.45, label: "Raised seat" },
  "threshold-ramp": { ratio: 0.22, label: "Threshold ramp" },
  "cable-covers": { ratio: 0.1, label: "Cable cover" },
  "switch-move": { ratio: 1, label: "Switch in reach" },
  "dry-zone": { ratio: 1.3, label: "Shower partition" },
  "sos-button": { ratio: 1, label: "SOS button" },
};
export const OVERLAY_IDS = Object.keys(OVERLAY_SHAPES);
