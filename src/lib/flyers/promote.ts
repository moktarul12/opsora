import type { FlyerSpec } from "@/lib/flyers/types";

export type PromoChannel = "facebook" | "instagram" | "linkedin" | "whatsapp" | "email";

export const PROMO_CHANNELS: { id: PromoChannel; label: string; formatHint: string; savesAs: "FACEBOOK" | "INSTAGRAM" | "LINKEDIN" | null }[] = [
  { id: "facebook", label: "Facebook", formatHint: "Square or portrait", savesAs: "FACEBOOK" },
  { id: "instagram", label: "Instagram", formatHint: "Portrait or story", savesAs: "INSTAGRAM" },
  { id: "linkedin", label: "LinkedIn", formatHint: "Banner or square", savesAs: "LINKEDIN" },
  { id: "whatsapp", label: "WhatsApp", formatHint: "Any, sent by you", savesAs: null },
  { id: "email", label: "Email", formatHint: "Banner or square", savesAs: null },
];

const plain = (s: string) => s.replace(/\*/g, "").trim();

export function flyerTags(spec: FlyerSpec, count: number) {
  const area = (spec.business.areas || "").split(",")[0]?.trim().replace(/[^A-Za-z0-9]/g, "");
  const city = "Bengaluru";
  const base = ["#LocalBusiness", `#${city}`, "#SmallBusiness", "#SupportLocal"];
  const secure = /cctv|secur|camera/i.test(spec.headline + spec.subhead + spec.business.name);
  const topical = secure ? ["#CCTV", "#HomeSecurity", "#SecuritySolutions", "#CCTVInstallation", "#SafeHome"] : [];
  const tags = [...(area ? [`#${area}`] : []), ...topical, ...base];
  return Array.from(new Set(tags)).slice(0, count);
}

function contactLine(spec: FlyerSpec, emoji: boolean) {
  const b = spec.business;
  const parts: string[] = [];
  if (b.phone) parts.push(`${emoji ? "📞 " : "Call "}${b.phone}`);
  if (b.address && spec.show.address) parts.push(`${emoji ? "📍 " : ""}${b.address}`);
  return parts.join(emoji ? "\n" : " · ");
}

export function buildCaption(channel: PromoChannel, spec: FlyerSpec): string {
  const head = plain(spec.headline);
  const sub = spec.subhead.trim();
  const bullets = spec.bullets.filter((x) => x.trim()).slice(0, 4);
  const b = spec.business;
  const cta = spec.cta.trim();

  switch (channel) {
    case "facebook":
      return [
        head,
        sub,
        bullets.length ? bullets.map((x) => `✅ ${x}`).join("\n") : "",
        cta ? `👉 ${cta}` : "",
        contactLine(spec, true),
        flyerTags(spec, 5).join(" "),
      ]
        .filter(Boolean)
        .join("\n\n");
    case "instagram":
      return [
        `${head} ✨`,
        sub,
        bullets.length ? bullets.map((x) => `• ${x}`).join("\n") : "",
        cta ? `${cta} (link in bio or DM us)` : "",
        b.phone ? `📞 ${b.phone}` : "",
        ".\n" + flyerTags(spec, 10).join(" "),
      ]
        .filter(Boolean)
        .join("\n\n");
    case "linkedin":
      return [
        head,
        sub,
        bullets.length ? bullets.map((x) => `– ${x}`).join("\n") : "",
        cta ? `${cta}.` : "",
        contactLine(spec, false),
        flyerTags(spec, 3).join(" "),
      ]
        .filter(Boolean)
        .join("\n\n");
    case "whatsapp":
      return [
        `*${head}*`,
        sub,
        bullets.length ? bullets.map((x) => `✔ ${x}`).join("\n") : "",
        cta ? `${cta}: ${b.phone || ""}`.trim() : "",
        `– ${b.name}`,
      ]
        .filter(Boolean)
        .join("\n\n");
    case "email":
      return `${head}\n\n${sub}`;
  }
}

export function whatsappLink(spec: FlyerSpec, phone?: string) {
  const text = encodeURIComponent(buildCaption("whatsapp", spec));
  const digits = (phone || "").replace(/\D/g, "");
  return digits ? `https://wa.me/${digits.length === 10 ? "91" + digits : digits}?text=${text}` : `https://wa.me/?text=${text}`;
}

export type Wave = { label: string; dayOffset: number; hour: number; note: string };

export const WAVES: Wave[] = [
  { label: "Launch", dayOffset: 0, hour: 18, note: "Evening, when people are scrolling." },
  { label: "Reminder", dayOffset: 3, hour: 12, note: "Lunch-hour nudge for those who missed it." },
  { label: "Last call", dayOffset: 6, hour: 19, note: "Urgency before the offer ends." },
];

export function waveDate(base: Date, wave: Wave) {
  const d = new Date(base);
  d.setDate(d.getDate() + wave.dayOffset);
  d.setHours(wave.hour, 0, 0, 0);
  if (d.getTime() < Date.now()) d.setDate(d.getDate() + 1);
  return d;
}
