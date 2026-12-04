import { contrastRatio, surfaceColor } from "@/lib/flyers/render";
import type { FlyerSpec } from "@/lib/flyers/types";

export type Check = { id: string; level: "ok" | "warn" | "fail"; label: string; hint: string };

export function designChecks(spec: FlyerSpec): { score: number; checks: Check[] } {
  const checks: Check[] = [];
  const headPlain = spec.headline.replace(/\*/g, "").trim();
  const words = headPlain.split(/\s+/).filter(Boolean);
  const b = spec.business;

  // Headline
  if (!headPlain) checks.push({ id: "head", level: "fail", label: "No headline", hint: "A flyer without a headline is skipped in half a second." });
  else if (words.length > 12 || headPlain.length > 80)
    checks.push({ id: "head", level: "warn", label: "Headline is long", hint: `${words.length} words. Aim for 4–9 so it reads from across a room.` });
  else checks.push({ id: "head", level: "ok", label: "Headline is scannable", hint: `${words.length} words.` });

  // Highlight
  if (spec.headline.includes("*")) checks.push({ id: "hl", level: "ok", label: "Key words highlighted", hint: "Eyes land on the highlighted words first." });
  else checks.push({ id: "hl", level: "warn", label: "No highlighted words", hint: "Wrap the most important words in *stars* to make them pop." });

  // Contact
  const hasPhone = spec.show.phone && /\d{10}/.test((b.phone || "").replace(/\D/g, ""));
  const hasAnyContact = hasPhone || (spec.show.email && !!b.email) || (spec.show.website && !!b.website);
  if (!hasAnyContact) checks.push({ id: "contact", level: "fail", label: "No way to contact you", hint: "Show a phone number or email so interest can become an enquiry." });
  else if (!hasPhone) checks.push({ id: "contact", level: "warn", label: "No phone number", hint: "In local business, a visible phone number gets the most responses." });
  else checks.push({ id: "contact", level: "ok", label: "Phone number visible", hint: b.phone });

  // CTA
  if (!spec.cta.trim()) checks.push({ id: "cta", level: "warn", label: "No call to action", hint: "Tell people exactly what to do next: Call, Book, Visit." });
  else checks.push({ id: "cta", level: "ok", label: "Clear call to action", hint: spec.cta });

  // Contrast
  const ratio = contrastRatio(spec.palette.ink, surfaceColor(spec));
  if (ratio < 3) checks.push({ id: "contrast", level: "fail", label: "Text is hard to read", hint: `Contrast ${ratio.toFixed(1)}:1. Pick a darker or lighter colour.` });
  else if (ratio < 4.5) checks.push({ id: "contrast", level: "warn", label: "Contrast could be stronger", hint: `${ratio.toFixed(1)}:1. Aim for 4.5:1 or higher.` });
  else checks.push({ id: "contrast", level: "ok", label: "Text contrast is strong", hint: `${ratio.toFixed(1)}:1.` });

  const btn = contrastRatio(spec.palette.accent, spec.palette.onAccent);
  if (btn < 3) checks.push({ id: "btn", level: "warn", label: "Button text is faint", hint: `${btn.toFixed(1)}:1 between button and label.` });

  // Trust
  if (!spec.show.logo) checks.push({ id: "logo", level: "warn", label: "Logo hidden", hint: "Customers trust faces and marks they recognise." });
  else if (!b.logoDataUrl) checks.push({ id: "logo", level: "warn", label: "Using a monogram", hint: "Upload your logo in the Business tab for a more trustworthy look." });
  else checks.push({ id: "logo", level: "ok", label: "Logo in place", hint: b.name });

  if (spec.show.bullets) {
    const n = spec.bullets.filter((x) => x.trim()).length;
    if (n === 0) checks.push({ id: "bul", level: "warn", label: "Bullets are empty", hint: "Three short proof points beat a paragraph." });
    else if (n > 4) checks.push({ id: "bul", level: "warn", label: "Too many bullets", hint: "Only the first four are shown." });
  }

  if (!b.address && spec.show.address) checks.push({ id: "addr", level: "warn", label: "No address", hint: "Local customers want to know you are nearby." });

  const fails = checks.filter((c) => c.level === "fail").length;
  const warns = checks.filter((c) => c.level === "warn").length;
  const score = Math.max(0, 100 - fails * 22 - warns * 7);
  return { score, checks };
}
