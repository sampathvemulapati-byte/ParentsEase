// Line drawings that show the field assistant where to stand and what to photograph.
// Floor plans are seen from above; numbered markers are camera positions, in order.
import type { ReactNode } from "react";

const INK = "var(--fig-ink)";
const FLOOR = "var(--fig-floor)";
const WOOD = "var(--fig-wood)";
const WATER = "var(--fig-water)";
const CAM = "var(--teal)";

function Cam({ x, y, a, n, active }: { x: number; y: number; a: number; n: number; active?: boolean }) {
  // a = direction the camera looks, in degrees (0 = right, 90 = down)
  const r = (d: number) => (d * Math.PI) / 180;
  const L = 62, s = 24;
  const p1 = [x + L * Math.cos(r(a - s)), y + L * Math.sin(r(a - s))];
  const p2 = [x + L * Math.cos(r(a + s)), y + L * Math.sin(r(a + s))];
  return (
    <g className={active ? "cam on" : "cam"}>
      <path d={`M${x} ${y}L${p1[0]} ${p1[1]}A${L} ${L} 0 0 1 ${p2[0]} ${p2[1]}Z`} fill={CAM} opacity={active ? 0.28 : 0.13} />
      <circle cx={x} cy={y} r={11} fill={CAM} stroke="#fff" strokeWidth={2.5} />
      <text x={x} y={y + 4.2} textAnchor="middle" fontSize="12" fontWeight="700" fill="#fff" fontFamily="var(--font-body)">{n}</text>
    </g>
  );
}

function Plan({ children, door }: { children: ReactNode; door?: [number, number] }) {
  const [d1, d2] = door || [40, 92];
  return (
    <>
      <rect x="20" y="16" width="280" height="176" rx="4" fill={FLOOR} />
      <path d={`M${d1} 192H20V16h280v176H${d2}`} fill="none" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
      <path d={`M${d1} 192a${d2 - d1} ${d2 - d1} 0 0 1 ${d2 - d1} -${d2 - d1}`} fill="none" stroke={INK} strokeWidth="1.4" strokeDasharray="3 4" />
      <line x1={d1} y1="192" x2={d1} y2={192 - (d2 - d1)} stroke={INK} strokeWidth="2" />
      {children}
    </>
  );
}

const Label = ({ x, y, t }: { x: number; y: number; t: string }) => (
  <text x={x} y={y} textAnchor="middle" fontSize="10.5" fill={INK} opacity={0.75} fontFamily="var(--font-body)">{t}</text>
);

const ROOMS: Record<string, { body: ReactNode; cams: { x: number; y: number; a: number }[] }> = {
  bathroom: {
    body: (
      <>
        {/* threshold strip */}
        <rect x="40" y="187" width="52" height="7" fill={INK} opacity={0.5} />
        {/* bathing area with kerb */}
        <rect x="24" y="20" width="108" height="86" fill={WATER} />
        <path d="M24 106h108V20" fill="none" stroke={INK} strokeWidth="2.5" />
        <circle cx="62" cy="60" r="15" fill="#fff" stroke={INK} strokeWidth="2" />
        <circle cx="62" cy="60" r="10" fill={WATER} />
        <rect x="88" y="48" width="22" height="22" rx="4" fill={WOOD} stroke={INK} strokeWidth="2" />
        <rect x="56" y="20" width="24" height="8" fill={INK} />
        <Label x={78} y={96} t="bath area" />
        {/* geyser */}
        <rect x="24" y="30" width="10" height="26" rx="2" fill="#fff" stroke={INK} strokeWidth="1.6" />
        {/* toilet: squat pan */}
        <ellipse cx="236" cy="56" rx="22" ry="32" fill="#fff" stroke={INK} strokeWidth="2" />
        <ellipse cx="236" cy="50" rx="11" ry="17" fill={WATER} />
        <rect x="206" y="68" width="10" height="18" rx="3" fill={INK} opacity={0.3} />
        <rect x="256" y="68" width="10" height="18" rx="3" fill={INK} opacity={0.3} />
        <Label x={236} y={104} t="toilet" />
        {/* washbasin */}
        <path d="M296 128v40h-22a20 20 0 0 1 0-40z" fill="#fff" stroke={INK} strokeWidth="2" />
        {/* drain */}
        <circle cx="150" cy="128" r="7" fill="#fff" stroke={INK} strokeWidth="1.6" />
        <path d="M145 128h10M150 123v10" stroke={INK} strokeWidth="1.2" />
      </>
    ),
    cams: [
      { x: 66, y: 172, a: -70 },
      { x: 236, y: 150, a: -90 },
      { x: 140, y: 150, a: -125 },
      { x: 190, y: 120, a: 180 },
      { x: 118, y: 176, a: 180 },
    ],
  },
  bedroom: {
    body: (
      <>
        <rect x="150" y="20" width="110" height="120" rx="6" fill={WOOD} stroke={INK} strokeWidth="2" />
        <rect x="160" y="26" width="40" height="22" rx="6" fill="#fff" stroke={INK} strokeWidth="1.6" />
        <rect x="210" y="26" width="40" height="22" rx="6" fill="#fff" stroke={INK} strokeWidth="1.6" />
        <Label x={205} y={98} t="bed" />
        <rect x="268" y="24" width="28" height="28" rx="3" fill="#fff" stroke={INK} strokeWidth="1.6" />
        <rect x="24" y="20" width="70" height="30" rx="3" fill={WOOD} stroke={INK} strokeWidth="2" />
        <Label x={59} y={40} t="almirah" />
        {/* toilet door on right wall */}
        <rect x="294" y="140" width="10" height="44" fill="#fff" stroke={INK} strokeWidth="2" />
        <Label x={270} y={166} t="to toilet" />
        <path d="M206 150q20 20 78 14" fill="none" stroke={CAM} strokeWidth="2" strokeDasharray="4 5" />
      </>
    ),
    cams: [
      { x: 66, y: 172, a: -45 },
      { x: 132, y: 96, a: 0 },
      { x: 196, y: 160, a: 10 },
      { x: 282, y: 80, a: 120 },
    ],
  },
  living: {
    body: (
      <>
        <rect x="30" y="22" width="130" height="40" rx="10" fill={WOOD} stroke={INK} strokeWidth="2" />
        <Label x={95} y={46} t="sofa" />
        <rect x="70" y="84" width="60" height="34" rx="4" fill="#fff" stroke={INK} strokeWidth="2" />
        <rect x="200" y="50" width="80" height="60" rx="3" fill="none" stroke={INK} strokeWidth="1.6" strokeDasharray="2 3" />
        <Label x={240} y={84} t="rug" />
        <rect x="256" y="20" width="40" height="10" fill={INK} />
        <path d="M296 40c-20 6-24 30-60 36" fill="none" stroke={INK} strokeWidth="1.4" />
      </>
    ),
    cams: [
      { x: 66, y: 172, a: -55 },
      { x: 95, y: 150, a: -90 },
      { x: 190, y: 160, a: -55 },
      { x: 270, y: 130, a: -70 },
    ],
  },
  kitchen: {
    body: (
      <>
        <rect x="24" y="20" width="272" height="34" fill={WOOD} stroke={INK} strokeWidth="2" />
        <rect x="262" y="54" width="34" height="110" fill={WOOD} stroke={INK} strokeWidth="2" />
        <circle cx="80" cy="37" r="9" fill="#fff" stroke={INK} strokeWidth="1.6" />
        <circle cx="106" cy="37" r="9" fill="#fff" stroke={INK} strokeWidth="1.6" />
        <Label x={93} y={70} t="stove" />
        <rect x="190" y="24" width="44" height="26" rx="4" fill={WATER} stroke={INK} strokeWidth="1.6" />
        <Label x={212} y={70} t="sink" />
        <circle cx="40" cy="80" r="12" fill="#fff" stroke={INK} strokeWidth="1.8" />
        <Label x={40} y={104} t="cylinder" />
      </>
    ),
    cams: [
      { x: 66, y: 172, a: -60 },
      { x: 160, y: 110, a: -90 },
      { x: 212, y: 120, a: -90 },
      { x: 96, y: 120, a: -100 },
    ],
  },
  entrance: {
    body: (
      <>
        <rect x="20" y="16" width="280" height="96" fill={FLOOR} />
        <path d="M20 112V16h280v96" fill="none" stroke={INK} strokeWidth="5" />
        <rect x="128" y="104" width="64" height="12" fill={INK} opacity={0.55} />
        <Label x={160} y={80} t="inside" />
        {[0, 1, 2].map((i) => <rect key={i} x={110} y={124 + i * 22} width={100} height={20} fill="#fff" stroke={INK} strokeWidth="1.8" />)}
        <line x1="224" y1="120" x2="224" y2="190" stroke={INK} strokeWidth="3" strokeLinecap="round" />
        <rect x="236" y="124" width="54" height="26" rx="3" fill={WOOD} stroke={INK} strokeWidth="1.6" />
        <Label x={263} y={166} t="footwear" />
      </>
    ),
    cams: [
      { x: 160, y: 205, a: -90 },
      { x: 90, y: 112, a: 0 },
      { x: 60, y: 180, a: -20 },
      { x: 262, y: 200, a: -90 },
    ],
  },
  stairs: {
    body: (
      <>
        <rect x="100" y="16" width="120" height="176" fill="#fff" stroke={INK} strokeWidth="2" />
        {Array.from({ length: 9 }).map((_, i) => <line key={i} x1="100" x2="220" y1={36 + i * 18} y2={36 + i * 18} stroke={INK} strokeWidth="1.6" />)}
        <line x1="94" y1="20" x2="94" y2="188" stroke={INK} strokeWidth="4" strokeLinecap="round" />
        <path d="M160 180V30" stroke={INK} strokeWidth="1.4" markerEnd="url(#arr)" />
        <Label x={160} y={12} t="up" />
      </>
    ),
    cams: [
      { x: 160, y: 205, a: -90 },
      { x: 250, y: 20, a: 135 },
      { x: 60, y: 100, a: 0 },
      { x: 250, y: 120, a: 180 },
    ],
  },
  puja: {
    body: (
      <>
        <rect x="100" y="20" width="120" height="30" fill={WOOD} stroke={INK} strokeWidth="2" />
        <circle cx="130" cy="64" r="6" fill="#f2b84b" stroke={INK} strokeWidth="1.4" />
        <circle cx="190" cy="64" r="6" fill="#f2b84b" stroke={INK} strokeWidth="1.4" />
        <rect x="132" y="96" width="56" height="40" rx="6" fill="#fff" stroke={INK} strokeWidth="1.6" strokeDasharray="3 3" />
        <Label x={160} y={120} t="sits here" />
      </>
    ),
    cams: [
      { x: 66, y: 172, a: -45 },
      { x: 240, y: 118, a: 180 },
      { x: 90, y: 70, a: 0 },
    ],
  },
  balcony: {
    body: (
      <>
        <rect x="20" y="16" width="280" height="80" fill={WATER} opacity={0.6} />
        <line x1="20" y1="20" x2="300" y2="20" stroke={INK} strokeWidth="3" strokeDasharray="1 6" strokeLinecap="round" />
        <line x1="40" y1="40" x2="280" y2="40" stroke={INK} strokeWidth="1.2" />
        <Label x={160} y={56} t="clothesline" />
        <rect x="240" y="62" width="44" height="30" rx="4" fill="#fff" stroke={INK} strokeWidth="1.6" />
        <circle cx="50" cy="76" r="10" fill="var(--sage)" />
      </>
    ),
    cams: [
      { x: 66, y: 172, a: -90 },
      { x: 200, y: 150, a: -70 },
      { x: 120, y: 140, a: -90 },
    ],
  },
  other: {
    body: (
      <>
        <rect x="150" y="30" width="100" height="60" rx="6" fill={WOOD} stroke={INK} strokeWidth="2" />
        <path d="M40 120h120" stroke={INK} strokeWidth="1.4" strokeDasharray="4 4" />
      </>
    ),
    cams: [
      { x: 66, y: 172, a: -50 },
      { x: 150, y: 160, a: -100 },
      { x: 270, y: 150, a: -110 },
    ],
  },
};

export function RoomFigure({ room, active, count }: { room: string; active?: number; count: number }) {
  const f = ROOMS[room] || ROOMS.other;
  const noDoor = room === "entrance" || room === "stairs";
  const body = noDoor ? f.body : <Plan>{f.body}</Plan>;
  return (
    <svg viewBox="0 0 320 214" className="fig" role="img" aria-label="Where to stand for each photo">
      <defs>
        <marker id="arr" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill={INK} /></marker>
      </defs>
      {noDoor && room === "entrance" ? f.body : body}
      {f.cams.slice(0, count).map((c, i) => <Cam key={i} {...c} n={i + 1} active={active === i} />)}
    </svg>
  );
}

// Side views of the toilets found in Indian homes, so the assistant can match what they see.
export function ToiletFigure({ type }: { type: string }) {
  const common = { fill: "#fff", stroke: INK, strokeWidth: 2.2, strokeLinejoin: "round" as const };
  return (
    <svg viewBox="0 0 120 80" className="fig sm" aria-hidden="true">
      <line x1="6" y1="70" x2="114" y2="70" stroke={INK} strokeWidth="2.5" />
      {type === "indian" && (
        <>
          <ellipse cx="60" cy="58" rx="40" ry="13" {...common} />
          <ellipse cx="60" cy="58" rx="24" ry="7" fill={WATER} stroke={INK} strokeWidth="1.4" />
          <rect x="26" y="48" width="14" height="8" rx="3" fill={INK} opacity={0.35} />
          <rect x="80" y="48" width="14" height="8" rx="3" fill={INK} opacity={0.35} />
          <path d="M20 70h80" stroke={INK} strokeWidth="2.5" />
        </>
      )}
      {type === "anglo" && (
        <>
          <path d="M30 70V52h60v18" {...common} />
          <path d="M24 52c0-6 72-6 72 0z" {...common} />
          <rect x="40" y="60" width="10" height="5" rx="2" fill={INK} opacity={0.35} />
          <rect x="70" y="60" width="10" height="5" rx="2" fill={INK} opacity={0.35} />
        </>
      )}
      {type === "western" && (
        <>
          <rect x="74" y="18" width="20" height="26" rx="3" {...common} />
          <path d="M40 70l4-16h46v16z" {...common} />
          <path d="M30 44h62v8c0 6-8 6-12 6H38c-6 0-8-8-8-14z" {...common} />
        </>
      )}
      {type === "wallhung" && (
        <>
          <line x1="100" y1="6" x2="100" y2="70" stroke={INK} strokeWidth="4" />
          <rect x="80" y="14" width="18" height="24" rx="3" {...common} />
          <path d="M40 46h58v12c0 4-6 6-10 6H54c-10 0-14-8-14-18z" {...common} />
          <Label x={56} y={77} t="" />
        </>
      )}
    </svg>
  );
}

// Side view of the two mobility tests.
export function TestFigure({ test }: { test: "tug" | "chair" }) {
  const person = (x: number, sit: boolean) => (
    <g stroke={INK} strokeWidth="3" strokeLinecap="round" fill="none">
      <circle cx={x} cy={sit ? 30 : 18} r="7" fill="var(--fig-wood)" />
      {sit ? (
        <path d={`M${x} 38v22h18v24M${x} 46l12 6`} />
      ) : (
        <path d={`M${x} 26v30l-8 28M${x} 56l8 28M${x} 34l-10 14M${x} 34l10 14`} />
      )}
    </g>
  );
  return (
    <svg viewBox="0 0 300 100" className="fig" aria-hidden="true">
      <line x1="6" y1="88" x2="294" y2="88" stroke={INK} strokeWidth="2.5" />
      <g stroke={INK} strokeWidth="2.5" fill="none">
        <path d="M30 88V60h28v28M30 60V30M30 52h30" />
      </g>
      {test === "tug" ? (
        <>
          {person(46, true)}
          <path d="M70 94h190" stroke={CAM} strokeWidth="2" markerEnd="url(#ar2)" />
          <defs><marker id="ar2" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill={CAM} /></marker></defs>
          <text x="165" y="80" textAnchor="middle" fontSize="12" fill={INK} fontFamily="var(--font-body)">3 metres, turn, come back, sit</text>
          <path d="M262 88l8-22 8 22z" fill="#f29b4b" stroke={INK} strokeWidth="1.6" />
          {person(200, false)}
        </>
      ) : (
        <>
          {person(46, true)}
          <path d="M100 70c20-30 40-30 60 0" fill="none" stroke={CAM} strokeWidth="2" strokeDasharray="4 4" />
          {person(190, false)}
          <text x="230" y="30" fontSize="12" fill={INK} fontFamily="var(--font-body)">arms crossed</text>
          <text x="230" y="46" fontSize="12" fill={INK} fontFamily="var(--font-body)">count full stands</text>
          <text x="230" y="62" fontSize="12" fill={INK} fontFamily="var(--font-body)">in 30 seconds</text>
        </>
      )}
    </svg>
  );
}
