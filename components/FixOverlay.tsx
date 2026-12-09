// The ParentsEase product drawn onto the family's own photo, so they can see the fix in place.
import type { Overlay } from "@/lib/types";
import { OVERLAY_SHAPES } from "@/lib/overlays";

const STEEL = "url(#pe-steel)";

function Art({ id }: { id: string }) {
  // drawn in a 100 x (100*ratio) box
  switch (id) {
    case "grab-toilet": case "grab-bath": case "grab-entry":
      return (
        <>
          <rect x="1" y="2" width="13" height="16" rx="3" fill="#cfd8dc" stroke="#112836" strokeWidth="1.2" />
          <rect x="86" y="2" width="13" height="16" rx="3" fill="#cfd8dc" stroke="#112836" strokeWidth="1.2" />
          <rect x="6" y="5" width="88" height="10" rx="5" fill={STEEL} stroke="#112836" strokeWidth="1" />
        </>
      );
    case "stair-rail":
      return <><rect x="0" y="2" width="100" height="4" rx="2" fill={STEEL} stroke="#112836" strokeWidth=".6" />{[8, 50, 92].map((x) => <rect key={x} x={x - 1.5} y="5" width="3" height="3" fill="#90a4ae" />)}</>;
    case "bed-rail":
      return <path d="M6 52V8h88v44M6 22h88M6 36h88" fill="none" stroke={STEEL} strokeWidth="5" strokeLinecap="round" />;
    case "anti-skid-mat":
      return (
        <>
          <rect x="1" y="1" width="98" height="53" rx="6" fill="#0a988b" fillOpacity=".85" stroke="#112836" strokeWidth="1" />
          {Array.from({ length: 6 }).map((_, r) => Array.from({ length: 12 }).map((_, c) => <circle key={r + "-" + c} cx={8 + c * 7.6} cy={8 + r * 8} r="1.8" fill="#34f2e0" fillOpacity=".7" />))}
        </>
      );
    case "anti-skid-tape":
      return <>{[0, 1, 2].map((i) => <rect key={i} x="0" y={2 + i * 11} width="100" height="6" rx="1" fill="#112836" fillOpacity=".85" stroke="#34f2e0" strokeWidth=".8" strokeDasharray="2 2" />)}</>;
    case "night-light":
      return (
        <>
          <circle cx="50" cy="50" r="48" fill="url(#pe-glow)" />
          <rect x="38" y="38" width="24" height="24" rx="5" fill="#fff" stroke="#112836" strokeWidth="1.5" />
          <circle cx="50" cy="50" r="6" fill="#ffd36b" />
        </>
      );
    case "emergency-light":
      return <><rect x="4" y="12" width="92" height="26" rx="6" fill="#fff" stroke="#112836" strokeWidth="1.5" /><rect x="12" y="18" width="76" height="14" rx="3" fill="#ffe7a3" /></>;
    case "shower-chair":
      return (
        <g fill="none" stroke="#112836" strokeWidth="2.2" strokeLinecap="round">
          <rect x="16" y="6" width="68" height="34" rx="6" fill="#ffffff" fillOpacity=".95" />
          <rect x="10" y="48" width="80" height="12" rx="4" fill="#ffffff" />
          <path d="M18 60l-6 44M82 60l6 44M30 60l-2 44M70 60l2 44" stroke={STEEL} strokeWidth="4" />
        </g>
      );
    case "commode-chair":
      return (
        <g fill="none" stroke={STEEL} strokeWidth="5" strokeLinecap="round">
          <path d="M8 92V30h84v62M8 30V14M92 30V14M4 14h20M76 14h20" />
          <ellipse cx="50" cy="34" rx="30" ry="8" stroke="#112836" strokeWidth="2" fill="#fff" />
        </g>
      );
    case "toilet-raiser":
      return <><rect x="6" y="10" width="88" height="26" rx="12" fill="#fff" stroke="#112836" strokeWidth="2" /><ellipse cx="50" cy="20" rx="28" ry="6" fill="#e0f2f1" /></>;
    case "threshold-ramp":
      return <path d="M0 22L30 2h40l30 20z" fill="#3f775e" stroke="#112836" strokeWidth="1.2" />;
    case "cable-covers":
      return <rect x="0" y="2" width="100" height="6" rx="3" fill="#eceff1" stroke="#112836" strokeWidth=".8" />;
    case "switch-move":
      return <><rect x="20" y="10" width="60" height="80" rx="8" fill="#fff" stroke="#112836" strokeWidth="2" /><rect x="40" y="28" width="20" height="44" rx="4" fill="#34f2e0" stroke="#112836" strokeWidth="1.5" /></>;
    case "dry-zone":
      return <><rect x="4" y="4" width="92" height="122" rx="3" fill="#b2ebf2" fillOpacity=".35" stroke="#112836" strokeWidth="1.5" /><line x1="20" y1="16" x2="40" y2="50" stroke="#fff" strokeWidth="3" opacity=".8" /></>;
    case "sos-button":
      return <><circle cx="50" cy="50" r="40" fill="#d23b2a" stroke="#fff" strokeWidth="5" /><text x="50" y="58" textAnchor="middle" fontSize="24" fontWeight="700" fill="#fff" fontFamily="sans-serif">SOS</text></>;
    default:
      return null;
  }
}

export default function FixOverlay({ o, imgRatio, label = true }: { o: Overlay; imgRatio: number; label?: boolean }) {
  const shape = OVERLAY_SHAPES[o.productId];
  if (!shape) return null;
  // image coordinates: width 1000, height 1000*imgRatio
  const W = 1000, H = 1000 * imgRatio;
  const w = o.w * W, h = w * shape.ratio;
  const cx = o.x * W, cy = o.y * H;
  return (
    <svg className="fix-overlay" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="pe-steel" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#f5f7f8" /><stop offset=".5" stopColor="#b0bec5" /><stop offset="1" stopColor="#78909c" /></linearGradient>
        <radialGradient id="pe-glow"><stop offset="0" stopColor="#ffe9a8" stopOpacity=".95" /><stop offset="1" stopColor="#ffe9a8" stopOpacity="0" /></radialGradient>
        <filter id="pe-shadow" x="-20%" y="-20%" width="140%" height="160%"><feDropShadow dx="0" dy="3" stdDeviation="4" floodOpacity=".45" /></filter>
      </defs>
      <g transform={`translate(${cx} ${cy}) rotate(${o.angle}) translate(${-w / 2} ${-h / 2}) scale(${w / 100})`} filter="url(#pe-shadow)">
        <Art id={o.productId} />
      </g>
      {label && (
        <g transform={`translate(${Math.min(W - 160, Math.max(160, cx))} ${Math.min(H - 24, cy + h / 2 + 70)})`}>
          <rect x={-shape.label.length * 15 - 24} y="-44" width={shape.label.length * 30 + 48} height="62" rx="31" fill="#112836" />
          <text x="0" y="0" textAnchor="middle" fontSize="36" fontWeight="600" fill="#34f2e0" fontFamily="Cabin, sans-serif">{shape.label}</text>
        </g>
      )}
    </svg>
  );
}
