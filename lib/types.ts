export type Role = "field" | "ot" | "admin" | "sales";
export type Severity = "high" | "medium" | "low";
export type AuditStatus = "draft" | "review" | "approved";

export interface MediaItem {
  id: string;
  path: string; // storage pathname, served through /api/file
  kind: "photo" | "frame";
  videoPath?: string; // original video, if kept
  t?: number; // seconds into the video, for frames
  caption?: string;
  createdAt: string;
}

export interface Finding {
  id: string;
  title: string;
  severity: Severity;
  mediaId: string | null; // which screenshot shows it
  pin: { x: number; y: number } | null; // 0..1 position on that screenshot (approximate)
  why: string;
  fix: string;
  productIds: string[];
  source: "ai" | "ot";
  hidden?: boolean;
  evidence?: string; // what in the picture shows it
  confidence?: "seen" | "likely" | "check"; // check = confirm on site
  overlay?: Overlay | null; // the fix drawn on the photo
  aiTitle?: string; // what the AI first said, to learn from OT changes
  aiSeverity?: Severity;
}

export interface Room {
  key: string;
  label: string;
  skipped?: boolean;
  notes: string;
  media: MediaItem[];
  videos: { path: string; createdAt: string }[];
  findings: Finding[];
  goodPoints: string[];
  analysedAt?: string;
  freeTips?: string[];
  aiNote?: string;
}

export interface Mobility {
  tugSeconds: number | null;
  tugWithAid: boolean;
  chairStands: number | null;
  usedArms: boolean;
  fellLastYear: boolean | null;
  feelsUnsteady: boolean | null;
  worriesAboutFalling: boolean | null;
  walkingAid: string;
  vision: string;
  notes: string;
}

export interface Summary {
  overall: Severity;
  headline: string;
  topActions: string[];
  needsInPersonOT: boolean;
  inPersonReason: string;
  freeTips?: string[]; // no-cost things the family can do today
  generatedAt: string;
}

export interface Review {
  otName: string;
  otQualification: string;
  otRegistration: string;
  notes: string;
  approvedAt?: string;
  lessonNote?: string; // OT's advice for future audits
  rejected?: { roomKey: string; title: string }[]; // AI findings the OT deleted
}

export interface Audit {
  id: string;
  createdAt: string;
  updatedAt: string;
  status: AuditStatus;
  elder: {
    name: string;
    age: number | null;
    sex: "female" | "male" | "other" | "";
    livesWith: string;
    conditions: string;
  };
  family: { name: string; phone: string; relation: string };
  home: { area: string; type: string; floor: string; toilets?: string[] };
  auditor: string;
  visitDate: string;
  consent: boolean;
  mobility: Mobility;
  rooms: Room[];
  summary: Summary | null;
  review: Review;
  reportKey: string;
  life?: LifeAtHome; // daily-life needs (food, cleaning, mood...), added Dec 2026
  aiUsage?: AiUsage; // recorded by the server, never by the browser
}

export interface LifeArea {
  answers: Record<string, boolean | number | null>; // question id -> Yes/No, or a scale value
  who: string;
  interest: "now" | "later" | "no" | "";
  pay: number | null; // rupees a month (or per visit) the family says they would pay
  notes: string;
  hiddenInReport?: boolean; // the OT can keep an area out of the family report
}

export interface LifeAtHome {
  areas: Record<string, LifeArea>;
  urgent: boolean; // parent spoke of not wanting to live: same-day follow-up
}

export interface AiUsage {
  calls: number;
  inputTokens: number;
  outputTokens: number;
  usd: number;
  lastAt: string;
}

export interface AuditSummary {
  id: string;
  elderName: string;
  area: string;
  status: AuditStatus;
  visitDate: string;
  updatedAt: string;
  overall: Severity | null;
  findings: number;
}

export interface Product {
  id: string;
  name: string;
  area: "bathroom" | "home" | "personal";
  price: number | null; // INR, set by ParentsEase in Admin
  note: string;
}

export interface Kit {
  id: string;
  name: string;
  area: "bathroom" | "home" | "both";
  productIds: string[];
  price: number | null;
}

export interface ServicePrice {
  id: string; // ServiceDef id in lib/needs.ts
  price: number | null; // INR per month or per visit
}

export interface Catalog {
  products: Product[];
  kits: Kit[];
  services?: ServicePrice[];
  updatedAt: string;
}

export interface Lesson {
  id: string;
  roomKey: string | null; // null = applies to every room
  text: string;
  kind: "removed" | "severity" | "added" | "note";
  auditId: string;
  createdAt: string;
  active: boolean;
}

export interface Overlay {
  productId: string;
  x: number; // centre, 0-1 of image width
  y: number; // centre, 0-1 of image height
  w: number; // width, 0-1 of image width
  angle: number; // degrees
}

export interface TeamMember {
  id: string;
  name: string;
  phone: string;
  role: "field" | "ot" | "sales";
  areas: string; // localities they cover, comma separated
  days: number[]; // working weekdays, 0 = Sunday
  start: string; // "09:00"
  end: string; // "18:00"
  active: boolean;
}

export type BookingStatus = "booked" | "assigned" | "in_progress" | "with_ot" | "report_sent" | "cancelled" | "no_show";

export interface Booking {
  id: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  elderName: string;
  elderAge: number | null;
  familyName: string;
  familyPhone: string;
  relation: string;
  address: string;
  area: string;
  mapLink: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM, 24h
  duration: number; // minutes
  assigneeId: string;
  pkg: string; // what sales sold
  price: number | null;
  payment: "paid" | "pending" | "free";
  source: string;
  notes: string;
  cancelled?: boolean;
  noShow?: boolean;
  auditId?: string;
}
