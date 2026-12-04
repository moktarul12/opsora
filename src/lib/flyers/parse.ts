import type { FlyerBusiness } from "@/lib/flyers/types";

export type ParsedInfo = {
  business: Partial<FlyerBusiness>;
  offer?: string;
  bullets: string[];
  found: string[];
};

const PHONE = /(?:\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}|(?:\+?91[\s-]?)?[6-9]\d{2}[\s-]?\d{3}[\s-]?\d{4}/;
const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
const WEB = /(?:https?:\/\/)?(?:www\.)[^\s,]+|https?:\/\/[^\s,]+/i;
const ADDRESS_HINT = /\b(road|rd\.?|street|st\.?|nagar|layout|cross|main|floor|block|sector|colony|junction|bengaluru|bangalore|karnataka|pin|560\d{3})\b/i;
const HOURS_HINT = /\b(\d{1,2}(:\d{2})?\s?(am|pm)|mon|tue|wed|thu|fri|sat|sun|open|hours|daily)\b/i;
const OFFER_HINT = /(%|\boff\b|\bfree\b|₹|\brs\.?\s?\d|\bdiscount\b|\bfestive\b|\bsale\b)/i;

function formatPhone(raw: string) {
  const digits = raw.replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "");
  if (digits.length === 10) return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
  return raw.trim();
}

/** Turn a pasted blob of business info (WhatsApp bio, visiting card text, website footer) into flyer fields. */
export function parseBusinessInfo(text: string): ParsedInfo {
  const business: Partial<FlyerBusiness> = {};
  const found: string[] = [];
  const bullets: string[] = [];
  let offer: string | undefined;

  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const used = new Set<number>();

  const email = text.match(EMAIL)?.[0];
  if (email) {
    business.email = email.toLowerCase();
    found.push("Email");
  }
  const phone = text.replace(EMAIL, " ").match(PHONE)?.[0];
  if (phone) {
    business.phone = formatPhone(phone);
    found.push("Phone");
  }
  const web = text.replace(EMAIL, " ").match(WEB)?.[0];
  if (web) {
    business.website = web.replace(/^https?:\/\//i, "").replace(/\/$/, "");
    found.push("Website");
  }

  lines.forEach((line, i) => {
    const lower = line.toLowerCase();
    const labelled = line.match(/^(name|business|company|tagline|slogan|address|location|hours|timings?|time|areas?|serving|offer|services?)\s*[:\-–]\s*(.+)$/i);
    if (labelled) {
      const key = labelled[1].toLowerCase();
      const val = labelled[2].trim();
      used.add(i);
      if (/^(name|business|company)/.test(key)) { business.name = val; found.push("Name"); }
      else if (/^(tagline|slogan)/.test(key)) { business.tagline = val; found.push("Tagline"); }
      else if (/^(address|location)/.test(key)) { business.address = val; found.push("Address"); }
      else if (/^(hours|timing|time)/.test(key)) { business.hours = val; found.push("Hours"); }
      else if (/^(area|serving)/.test(key)) { business.areas = val; found.push("Areas"); }
      else if (/^offer/.test(key)) { offer = val; found.push("Offer"); }
      else if (/^service/.test(key)) { val.split(/[,;|]/).map((x) => x.trim()).filter(Boolean).forEach((x) => bullets.push(x)); }
      return;
    }
    if (/^[-•✓✔*▪‣]\s+/.test(line)) {
      bullets.push(line.replace(/^[-•✓✔*▪‣]\s+/, ""));
      used.add(i);
      return;
    }
    if (EMAIL.test(line) || (phone && line.replace(/\D/g, "").includes(phone.replace(/\D/g, "").slice(-10)) && line.replace(/[\d\s+\-()]/g, "").length < 14)) {
      used.add(i);
      return;
    }
    if (!business.address && ADDRESS_HINT.test(lower) && line.length > 12) {
      business.address = line;
      found.push("Address");
      used.add(i);
      return;
    }
    if (!business.hours && HOURS_HINT.test(lower) && /\d/.test(line) && line.length < 70) {
      business.hours = line;
      found.push("Hours");
      used.add(i);
      return;
    }
    if (!offer && OFFER_HINT.test(lower) && line.length < 120) {
      offer = line.replace(/^(festive|special|limited|diwali|new year|summer)?\s*(offer|deal|sale|discount)\s*[:\-–]\s*/i, "").trim() || line;
      found.push("Offer");
      used.add(i);
    }
  });

  const rest = lines.filter((_, i) => !used.has(i)).filter((l) => !WEB.test(l));
  if (!business.name && rest[0] && rest[0].length <= 48) {
    business.name = rest[0].replace(/^[*#\s]+|[*#\s]+$/g, "");
    found.push("Name");
    rest.shift();
  }
  if (!business.tagline && rest[0] && rest[0].length <= 80) {
    business.tagline = rest[0];
    found.push("Tagline");
  }

  return { business, offer, bullets: bullets.slice(0, 6), found: Array.from(new Set(found)) };
}
