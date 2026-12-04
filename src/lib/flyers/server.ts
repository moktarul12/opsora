import type { BusinessProfile, Organization } from "@prisma/client";
import { parseJsonArray } from "@/lib/utils";
import { bestOn, contrastRatio } from "@/lib/flyers/render";
import { DEFAULT_SHOW, TEMPLATE_META, FORMATS, type FlyerBusiness, type FlyerSpec } from "@/lib/flyers/types";

type OrgWithProfile = Organization & { businessProfile: BusinessProfile | null };

/** The single source of truth for "who is this business" on a flyer. */
export function businessFromOrg(org: OrgWithProfile): FlyerBusiness {
  const p = org.businessProfile;
  const areas = parseJsonArray(p?.serviceAreas || "[]");
  return {
    name: p?.legalName || org.name,
    tagline: p?.tagline || "",
    phone: p?.phone || "",
    email: p?.email || "",
    website: p?.website || "",
    address: p?.address || "",
    hours: p?.hours || "",
    areas: areas.length ? areas.join(", ") : p?.city || "",
    logoDataUrl: p?.logoUrl?.startsWith("data:image/") ? p.logoUrl : undefined,
  };
}

export function parseSpec(json: string): FlyerSpec {
  try {
    const raw = JSON.parse(json) as Partial<FlyerSpec>;
    const template = raw.template && raw.template in TEMPLATE_META ? raw.template : "editorial";
    const palette = { ...TEMPLATE_META[template].palette, ...(raw.palette ?? {}) };
    // Heal older flyers whose button label ended up unreadable on the accent colour
    if (contrastRatio(palette.accent, palette.onAccent) < 3) palette.onAccent = bestOn(palette.accent);
    return {
      template,
      format: raw.format && raw.format in FORMATS ? raw.format : "square",
      headline: raw.headline ?? "",
      subhead: raw.subhead ?? "",
      badge: raw.badge ?? "",
      badgeNote: raw.badgeNote ?? "",
      bullets: Array.isArray(raw.bullets) ? raw.bullets.map(String) : [],
      cta: raw.cta ?? "",
      palette,
      show: { ...DEFAULT_SHOW, ...(raw.show ?? {}) },
      pattern: raw.pattern ?? TEMPLATE_META[template].pattern,
      business: {
        name: "",
        tagline: "",
        phone: "",
        email: "",
        website: "",
        address: "",
        hours: "",
        areas: "",
        ...(raw.business ?? {}),
      },
    };
  } catch {
    return parseSpec("{}");
  }
}

export function sanitizeSpec(input: unknown): FlyerSpec {
  const spec = parseSpec(JSON.stringify(input ?? {}));
  spec.headline = spec.headline.slice(0, 160);
  spec.subhead = spec.subhead.slice(0, 300);
  spec.badge = spec.badge.slice(0, 40);
  spec.badgeNote = spec.badgeNote.slice(0, 80);
  spec.cta = spec.cta.slice(0, 40);
  spec.bullets = spec.bullets.slice(0, 6).map((b) => b.slice(0, 80));
  const logo = spec.business.logoDataUrl;
  if (logo && (!logo.startsWith("data:image/") || logo.length > 700_000)) spec.business.logoDataUrl = undefined;
  return spec;
}
