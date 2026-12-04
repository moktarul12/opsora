import {
  DEFAULT_SHOW,
  TEMPLATE_META,
  type FlyerBusiness,
  type FlyerSpec,
  type FormatId,
  type Palette,
  type TemplateId,
} from "@/lib/flyers/types";
import { bestOn } from "@/lib/flyers/render";
import type { ParsedInfo } from "@/lib/flyers/parse";

export type GoalId = "offer" | "amc" | "festival" | "launch" | "referral" | "awareness";

export const GOALS: { id: GoalId; label: string; blurb: string; template: TemplateId; format: FormatId; emoji: string }[] = [
  { id: "offer", label: "Run an offer", blurb: "A limited-time discount that makes people call today.", template: "daylight", format: "square", emoji: "%" },
  { id: "amc", label: "Sell maintenance (AMC)", blurb: "Turn one-time customers into yearly revenue.", template: "controlroom", format: "portrait", emoji: "↻" },
  { id: "festival", label: "Festival greeting + offer", blurb: "Seasonal warmth with a reason to enquire.", template: "festival", format: "story", emoji: "✦" },
  { id: "launch", label: "Announce a launch", blurb: "New area, new service or new branch.", template: "card", format: "square", emoji: "★" },
  { id: "referral", label: "Get referrals", blurb: "Let happy customers bring their neighbours.", template: "bold", format: "portrait", emoji: "⇄" },
  { id: "awareness", label: "Build awareness", blurb: "A sharp question that earns attention first.", template: "editorial", format: "banner", emoji: "?" },
];

export function festivalFor(date = new Date()) {
  const map: Record<number, string> = {
    0: "Pongal",
    1: "Maha Shivaratri",
    2: "Ugadi",
    3: "Vishu",
    4: "Summer",
    5: "Monsoon",
    6: "Monsoon",
    7: "Independence Day",
    8: "Ganesh Chaturthi",
    9: "Dussehra",
    10: "Diwali",
    11: "Christmas & New Year",
  };
  return map[date.getMonth()];
}

export function paletteWithBrand(template: TemplateId, brandAccent?: string | null): Palette {
  const base = { ...TEMPLATE_META[template].palette };
  if (brandAccent && /^#[0-9a-fA-F]{6}$/.test(brandAccent) && template !== "bold") {
    base.accent = brandAccent;
    base.onAccent = bestOn(brandAccent);
  }
  return base;
}

/** Wrap the most persuasive token (a discount or price) in *stars*, falling back to the first two words. */
export function highlightKey(text: string) {
  const t = text.replace(/\*/g, "").trim();
  const m = t.match(/(₹\s?[\d,]+(?:\.\d+)?|\d+\s?%(?:\s?off)?|free)/i);
  if (m && m.index !== undefined) return `${t.slice(0, m.index)}*${m[0]}*${t.slice(m.index + m[0].length)}`;
  const words = t.split(/\s+/);
  return words.length > 3 ? `*${words.slice(0, 2).join(" ")}* ${words.slice(2).join(" ")}` : `*${t}*`;
}

export function starterSpec(opts: {
  goal: GoalId;
  business: FlyerBusiness;
  template?: TemplateId;
  format?: FormatId;
  brandAccent?: string | null;
  industry?: string;
  offerText?: string;
  bullets?: string[];
}): FlyerSpec {
  const goal = GOALS.find((g) => g.id === opts.goal) ?? GOALS[0];
  const template = opts.template ?? goal.template;
  const b = opts.business;
  const secure = /cctv|secur|camera/i.test(opts.industry ?? "cctv_security");
  const area = (b.areas || "").split(",")[0]?.trim() || "your area";
  const name = b.name || "our team";
  const prod = secure ? "CCTV installation" : "our services";
  const defaultBullets = secure
    ? ["Free site survey", "HD night-vision cameras", "1-year warranty"]
    : ["Free consultation", "Fast turnaround", "Satisfaction guaranteed"];
  const bullets = (opts.bullets?.length ? opts.bullets : defaultBullets).slice(0, 4);
  const offer = opts.offerText?.trim();

  const copy: Record<GoalId, Pick<FlyerSpec, "headline" | "subhead" | "badge" | "badgeNote" | "bullets" | "cta">> = {
    offer: {
      headline: offer ? highlightKey(offer) : `*20% off* on ${prod}`,
      subhead: `Limited-period offer for homes and shops in ${area}. Quick installation, clear pricing.`,
      badge: offer && offer.length <= 14 ? offer : "20% OFF",
      badgeNote: "Valid this month only",
      bullets,
      cta: "Call for a free quote",
    },
    amc: {
      headline: secure ? "Don't wait for a *breakdown*. Get an AMC." : "Don't wait for a *problem*. Get a yearly plan.",
      subhead: "Yearly care that keeps everything running: scheduled visits, priority repair, no surprises.",
      badge: "AMC PLANS",
      badgeNote: "Plans from ₹4,999 a year",
      bullets: secure ? ["Quarterly health checks", "Priority 4-hour response", "Cleaning and cable audit"] : ["Scheduled visits", "Priority response", "Transparent pricing"],
      cta: "Book your AMC",
    },
    festival: {
      headline: `Happy *${festivalFor()}* from ${name}`,
      subhead: secure ? "Light up your home and keep it protected. Festive installation offers inside." : "Warm wishes to you and your family. Festive offers inside.",
      badge: "FESTIVE OFFER",
      badgeNote: "Ask us about our festive bundle",
      bullets: secure ? ["Free site survey", "Fast installation", "Easy EMI options"] : ["Festive pricing", "Fast service", "Easy payment"],
      cta: "Message us today",
    },
    launch: {
      headline: `Now serving *${area}*`,
      subhead: `${name} brings trusted ${prod} to your neighbourhood. Meet the team, book a visit.`,
      badge: "NOW OPEN",
      badgeNote: "Walk in or call to book a visit",
      bullets,
      cta: "Book a visit",
    },
    referral: {
      headline: "Refer a neighbour. Get *₹1,000*.",
      subhead: "Know someone who needs our service? When they sign up, you earn a reward.",
      badge: "₹1,000 REWARD",
      badgeNote: "For every successful referral",
      bullets: ["No limit on referrals", "Paid within 7 days", "Works for homes and shops"],
      cta: "Share their number",
    },
    awareness: {
      headline: secure ? "Is your shop *safe* after 9 PM?" : "Is your business *ready* for the next rush?",
      subhead: secure
        ? "Most break-ins happen when nobody is watching. Night-vision cameras with phone alerts change that."
        : "Small fixes now save big costs later. Let us take a look.",
      badge: "FREE AUDIT",
      badgeNote: "A 30-minute check, no obligation",
      bullets: secure ? ["Night-vision coverage", "Live view on your phone", "Tamper alerts"] : ["No-obligation visit", "Clear written report", "Fixed quote"],
      cta: "Get a free audit",
    },
  };

  const c = copy[opts.goal];
  return {
    template,
    format: opts.format ?? goal.format,
    ...c,
    palette: paletteWithBrand(template, opts.brandAccent),
    show: { ...DEFAULT_SHOW },
    pattern: TEMPLATE_META[template].pattern,
    business: b,
  };
}

export function blankSpec(business: FlyerBusiness, brandAccent?: string | null): FlyerSpec {
  const template: TemplateId = "editorial";
  return {
    template,
    format: "square",
    headline: "Your *headline* goes here",
    subhead: "Add one sentence that explains the offer or the benefit.",
    badge: "",
    badgeNote: "",
    bullets: [],
    cta: "Call us today",
    palette: paletteWithBrand(template, brandAccent),
    show: { ...DEFAULT_SHOW, badge: false, bullets: false },
    pattern: "none",
    business,
  };
}

/** Rewrite the variable parts of a spec when the template changes, keeping the user's words. */
export function applyTemplate(spec: FlyerSpec, template: TemplateId, brandAccent?: string | null): FlyerSpec {
  return {
    ...spec,
    template,
    palette: paletteWithBrand(template, brandAccent),
    pattern: TEMPLATE_META[template].pattern,
  };
}

export const PALETTE_PRESETS: { name: string; accent: string }[] = [
  { name: "Signal gold", accent: "#c4a35a" },
  { name: "Safety orange", accent: "#e8590c" },
  { name: "Trust blue", accent: "#1f5f8b" },
  { name: "Go green", accent: "#2b9348" },
  { name: "Crimson", accent: "#c1121f" },
  { name: "Violet", accent: "#6d28d9" },
];

export type CopyVariant = { angle: string; why: string; headline: string; subhead: string; cta: string };

/** Three rewrites of the same offer from different persuasion angles. Used when no live AI key is connected. */
export function copyVariants(spec: FlyerSpec): CopyVariant[] {
  const plain = spec.headline.replace(/\*/g, "").trim();
  const area = (spec.business.areas || "").split(",")[0]?.trim() || "your area";
  const first = spec.bullets.find((x) => x.trim()) || "Free site visit";
  return [
    {
      angle: "Urgency",
      why: "A deadline moves people who are 'thinking about it'.",
      headline: `*This week only:* ${plain}`,
      subhead: `Slots are limited in ${area}. Call today and we will hold your visit.`,
      cta: "Claim my slot",
    },
    {
      angle: "Trust",
      why: "Local proof lowers the fear of choosing the wrong vendor.",
      headline: `Trusted by *${area}* neighbours`,
      subhead: `${spec.business.name}: clear pricing, a written quote and a warranty you can read. ${first}.`,
      cta: "See how it works",
    },
    {
      angle: "Benefit",
      why: "People buy the outcome, not the product.",
      headline: `Sleep easy. *We'll* watch over it.`,
      subhead: `${plain}. Simple setup, phone alerts and a team that picks up the phone.`,
      cta: "Get a free quote",
    },
  ];
}

export function mergeBusiness(base: FlyerBusiness, patch: Partial<FlyerBusiness>): FlyerBusiness {
  const out: FlyerBusiness = { ...base };
  (Object.keys(patch) as (keyof FlyerBusiness)[]).forEach((k) => {
    const v = patch[k];
    if (typeof v === "string" && v.trim()) (out as Record<string, string | undefined>)[k] = v.trim();
  });
  return out;
}

/** Shared by the live preview on the studio home and the server action, so what you see is what is created. */
export function specFromInfo(opts: {
  goal: GoalId;
  base: FlyerBusiness;
  parsed?: ParsedInfo | null;
  template?: TemplateId;
  format?: FormatId;
  brandAccent?: string | null;
  industry?: string;
}): FlyerSpec {
  const parsed = opts.parsed ?? null;
  const business = parsed ? mergeBusiness(opts.base, parsed.business) : opts.base;
  const spec = starterSpec({
    goal: opts.goal,
    business,
    template: opts.template,
    format: opts.format,
    brandAccent: opts.brandAccent,
    industry: opts.industry,
    offerText: parsed?.offer && parsed.offer.length <= 40 ? parsed.offer : undefined,
    bullets: parsed?.bullets?.length ? parsed.bullets : undefined,
  });
  if (parsed?.offer && parsed.offer.length > 40) spec.subhead = parsed.offer.slice(0, 200);
  return spec;
}
