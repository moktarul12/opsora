export type FormatId = "square" | "portrait" | "story" | "a4" | "banner";

export const FORMATS: Record<
  FormatId,
  { label: string; w: number; h: number; hint: string; short: string }
> = {
  square: { label: "Square", short: "1:1", w: 1080, h: 1080, hint: "Instagram · Facebook feed" },
  portrait: { label: "Portrait", short: "4:5", w: 1080, h: 1350, hint: "Instagram feed (tallest)" },
  story: { label: "Story", short: "9:16", w: 1080, h: 1920, hint: "Stories · Reels · WhatsApp status" },
  a4: { label: "A4 print", short: "A4", w: 1240, h: 1754, hint: "Print · notice board · PDF" },
  banner: { label: "Banner", short: "1.9:1", w: 1200, h: 628, hint: "LinkedIn · Facebook link · email" },
};

export type TemplateId = "controlroom" | "daylight" | "festival" | "editorial" | "bold" | "card";

export type Palette = {
  bg: string;
  bg2: string;
  ink: string;
  accent: string;
  muted: string;
  onAccent: string;
};

export type FlyerBusiness = {
  name: string;
  tagline: string;
  phone: string;
  email: string;
  website: string;
  address: string;
  hours: string;
  areas: string;
  logoDataUrl?: string;
};

export type FlyerShow = {
  logo: boolean;
  phone: boolean;
  email: boolean;
  website: boolean;
  address: boolean;
  hours: boolean;
  bullets: boolean;
  badge: boolean;
  area: boolean;
};

export type Pattern = "grid" | "rays" | "dots" | "none";

export type FlyerSpec = {
  template: TemplateId;
  format: FormatId;
  headline: string;
  subhead: string;
  badge: string;
  badgeNote: string;
  bullets: string[];
  cta: string;
  palette: Palette;
  show: FlyerShow;
  pattern: Pattern;
  business: FlyerBusiness;
};

export const DEFAULT_SHOW: FlyerShow = {
  logo: true,
  phone: true,
  email: true,
  website: false,
  address: true,
  hours: false,
  bullets: true,
  badge: true,
  area: true,
};

export const TEMPLATE_META: Record<
  TemplateId,
  { label: string; blurb: string; palette: Palette; pattern: Pattern }
> = {
  controlroom: {
    label: "Control Room",
    blurb: "Dark, viewfinder corners, amber signal. Premium security.",
    pattern: "grid",
    palette: { bg: "#071016", bg2: "#0f2530", ink: "#f3f6f8", accent: "#c4a35a", muted: "#8fa6b3", onAccent: "#10161a" },
  },
  daylight: {
    label: "Daylight",
    blurb: "Warm paper, confident diagonal. Friendly for homes and shops.",
    pattern: "dots",
    palette: { bg: "#f7f3ea", bg2: "#efe7d6", ink: "#14212b", accent: "#d9531e", muted: "#6b7780", onAccent: "#ffffff" },
  },
  festival: {
    label: "Festival Burst",
    blurb: "Radiant rays and centered type for seasonal offers.",
    pattern: "rays",
    palette: { bg: "#3a0f2e", bg2: "#8a1c3d", ink: "#fff6e6", accent: "#ffc83d", muted: "#f2c9b8", onAccent: "#2b0b1f" },
  },
  editorial: {
    label: "Editorial",
    blurb: "Quiet, typographic, magazine-grade. Great for B2B.",
    pattern: "none",
    palette: { bg: "#fbfbf9", bg2: "#f0efe9", ink: "#101820", accent: "#1f5f8b", muted: "#68737c", onAccent: "#ffffff" },
  },
  bold: {
    label: "Bold Poster",
    blurb: "Loud colour, huge type. Impossible to scroll past.",
    pattern: "none",
    palette: { bg: "#ffd23f", bg2: "#ffb703", ink: "#0b0b0b", accent: "#0b0b0b", muted: "#3b3b3b", onAccent: "#ffd23f" },
  },
  card: {
    label: "Card",
    blurb: "A clean panel floating on brand colour. Easy to read anywhere.",
    pattern: "none",
    palette: { bg: "#1f5f8b", bg2: "#17496b", ink: "#0f1c26", accent: "#e8590c", muted: "#5b6a75", onAccent: "#ffffff" },
  },
};
