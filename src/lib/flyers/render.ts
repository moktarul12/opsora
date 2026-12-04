import { FORMATS, type FlyerSpec, type Palette, type TemplateId } from "@/lib/flyers/types";

/* ───────────────────────── helpers ───────────────────────── */

export function esc(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function hexToRgb(hex: string): [number, number, number] {
  let h = (hex || "#000000").replace("#", "").trim();
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  if (!/^[0-9a-fA-F]{6}$/.test(h)) return [0, 0, 0];
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

export function luminance(hex: string) {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(a: string, b: string) {
  const la = luminance(a);
  const lb = luminance(b);
  const [hi, lo] = la > lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}

function hash(str: string) {
  let h = 5381;
  for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0;
  return Math.abs(h).toString(36);
}

export function initials(name: string) {
  const parts = name.replace(/[^A-Za-z0-9 ]/g, " ").split(/\s+/).filter(Boolean);
  if (!parts.length) return "O";
  return (parts[0][0] + (parts[1]?.[0] || "")).toUpperCase();
}

/** Pick dark or white text, whichever reads better on the given colour. */
export function bestOn(bg: string) {
  return contrastRatio(bg, "#10161a") >= contrastRatio(bg, "#ffffff") ? "#10161a" : "#ffffff";
}

/** Trig can differ in the last digit between Node and the browser; rounding keeps SSR and client markup identical. */
const r2 = (n: number) => Math.round(n * 100) / 100;

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

type Word = { t: string; hl: boolean };

function toWords(text: string, upper: boolean): Word[] {
  const words: Word[] = [];
  const segments = (upper ? text.toUpperCase() : text).split("*");
  segments.forEach((seg, i) => {
    seg
      .split(/\s+/)
      .filter(Boolean)
      .forEach((t) => words.push({ t, hl: i % 2 === 1 }));
  });
  return words;
}

function wrapWords(words: Word[], maxChars: number): Word[][] {
  const lines: Word[][] = [];
  let cur: Word[] = [];
  let len = 0;
  for (const w of words) {
    const add = (cur.length ? 1 : 0) + w.t.length;
    if (cur.length && len + add > maxChars) {
      lines.push(cur);
      cur = [w];
      len = w.t.length;
    } else {
      cur.push(w);
      len += add;
    }
  }
  if (cur.length) lines.push(cur);
  return lines;
}

function fit(opts: {
  text: string;
  maxW: number;
  maxH: number;
  base: number;
  min: number;
  lh: number;
  charW: number;
  upper?: boolean;
}) {
  const words = toWords(opts.text, !!opts.upper);
  if (!words.length) return { lines: [] as Word[][], size: opts.base, h: 0 };
  let size = opts.base;
  while (size >= opts.min) {
    const maxChars = Math.max(4, Math.floor(opts.maxW / (size * opts.charW)));
    const lines = wrapWords(words, maxChars);
    const h = lines.length * size * opts.lh;
    if (h <= opts.maxH) return { lines, size, h };
    size -= 2;
  }
  size = opts.min;
  const maxChars = Math.max(4, Math.floor(opts.maxW / (size * opts.charW)));
  let lines = wrapWords(words, maxChars);
  const maxLines = Math.max(1, Math.floor(opts.maxH / (size * opts.lh)));
  if (lines.length > maxLines) {
    lines = lines.slice(0, maxLines);
    const last = lines[maxLines - 1];
    last[last.length - 1] = { ...last[last.length - 1], t: last[last.length - 1].t.replace(/[.,;:!?]*$/, "") + "…" };
  }
  return { lines, size, h: lines.length * size * opts.lh };
}

function oneLine(text: string, maxW: number, size: number, charW = 0.52) {
  const maxChars = Math.max(4, Math.floor(maxW / (size * charW)));
  return text.length > maxChars ? text.slice(0, maxChars - 1).trimEnd() + "…" : text;
}

function textNode(o: {
  lines: Word[][];
  x: number;
  y: number;
  size: number;
  fill: string;
  hl: string;
  weight: number;
  font: string;
  anchor: "start" | "middle" | "end";
  lh: number;
  spacing?: number;
}) {
  const body = o.lines
    .map((line, i) => {
      const spans = line
        .map(
          (w, j) =>
            `<tspan${w.hl ? ` fill="${o.hl}"` : ""}>${esc(w.t)}${j < line.length - 1 ? " " : ""}</tspan>`
        )
        .join("");
      return `<tspan x="${o.x}" dy="${i === 0 ? 0 : o.size * o.lh}">${spans}</tspan>`;
    })
    .join("");
  return `<text xml:space="preserve" x="${o.x}" y="${o.y + o.size * 0.82}" font-size="${o.size}" font-family="${o.font}" font-weight="${o.weight}" fill="${o.fill}" text-anchor="${o.anchor}"${o.spacing ? ` letter-spacing="${o.spacing}"` : ""}>${body}</text>`;
}

function plainText(o: {
  text: string;
  x: number;
  y: number;
  size: number;
  fill: string;
  weight?: number;
  font: string;
  anchor?: "start" | "middle" | "end";
  opacity?: number;
  spacing?: number;
}) {
  return `<text x="${o.x}" y="${o.y + o.size * 0.82}" font-size="${o.size}" font-family="${o.font}" font-weight="${o.weight ?? 400}" fill="${o.fill}" text-anchor="${o.anchor ?? "start"}"${o.opacity ? ` opacity="${o.opacity}"` : ""}${o.spacing ? ` letter-spacing="${o.spacing}"` : ""}>${esc(o.text)}</text>`;
}

/* ───────────────────────── template styles ───────────────────────── */

type Style = {
  headFont: string;
  headWeight: number;
  headUpper: boolean;
  headCharW: number;
  bodyFont: string;
  align: "start" | "middle";
  badge: "circle" | "ribbon" | "tag" | "block";
  footer: "bar" | "plain";
  footerFill: (p: Palette) => string;
  footerInk: (p: Palette) => string;
  footerHi: (p: Palette) => string;
  ctaFill: (p: Palette) => string;
  ctaInk: (p: Palette) => string;
  bullet: "check" | "dash";
};

const SERIF = "Georgia, 'Times New Roman', serif";
const SANS = "'Helvetica Neue', Helvetica, Arial, sans-serif";

const STYLES: Record<TemplateId, Style> = {
  controlroom: {
    headFont: SERIF, headWeight: 700, headUpper: false, headCharW: 0.57, bodyFont: SANS,
    align: "start", badge: "circle", footer: "bar",
    footerFill: () => "rgba(255,255,255,0.06)", footerInk: (p) => p.muted, footerHi: (p) => p.ink,
    ctaFill: (p) => p.accent, ctaInk: (p) => p.onAccent, bullet: "check",
  },
  daylight: {
    headFont: SANS, headWeight: 800, headUpper: false, headCharW: 0.6, bodyFont: SANS,
    align: "start", badge: "ribbon", footer: "bar",
    footerFill: (p) => p.ink, footerInk: (p) => p.bg2, footerHi: (p) => p.bg,
    ctaFill: (p) => p.accent, ctaInk: (p) => p.onAccent, bullet: "check",
  },
  festival: {
    headFont: SERIF, headWeight: 700, headUpper: false, headCharW: 0.58, bodyFont: SANS,
    align: "middle", badge: "circle", footer: "plain",
    footerFill: (p) => p.bg, footerInk: (p) => p.muted, footerHi: (p) => p.ink,
    ctaFill: (p) => p.accent, ctaInk: (p) => p.onAccent, bullet: "dash",
  },
  editorial: {
    headFont: SERIF, headWeight: 600, headUpper: false, headCharW: 0.56, bodyFont: SANS,
    align: "start", badge: "tag", footer: "plain",
    footerFill: (p) => p.bg, footerInk: (p) => p.muted, footerHi: (p) => p.ink,
    ctaFill: (p) => p.accent, ctaInk: (p) => p.onAccent, bullet: "dash",
  },
  bold: {
    headFont: SANS, headWeight: 900, headUpper: true, headCharW: 0.7, bodyFont: SANS,
    align: "start", badge: "block", footer: "bar",
    footerFill: (p) => p.ink, footerInk: (p) => p.bg2, footerHi: (p) => p.bg,
    ctaFill: (p) => p.bg, ctaInk: (p) => p.ink, bullet: "check",
  },
  card: {
    headFont: SANS, headWeight: 800, headUpper: false, headCharW: 0.6, bodyFont: SANS,
    align: "start", badge: "ribbon", footer: "plain",
    footerFill: (p) => p.bg, footerInk: (p) => p.muted, footerHi: (p) => p.ink,
    ctaFill: (p) => p.accent, ctaInk: (p) => p.onAccent, bullet: "check",
  },
};

export function surfaceColor(spec: FlyerSpec) {
  if (spec.template === "card") return luminance(spec.palette.ink) < 0.4 ? "#ffffff" : "#101820";
  return spec.palette.bg;
}

/* ───────────────────────── background layers ───────────────────────── */

function backgroundLayer(spec: FlyerSpec, W: number, H: number, s: number, pad: number, uid: string) {
  const p = spec.palette;
  const defs: string[] = [];
  let shapes = "";

  switch (spec.template) {
    case "controlroom": {
      defs.push(
        `<linearGradient id="bg${uid}" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stop-color="${p.bg2}"/><stop offset="1" stop-color="${p.bg}"/></linearGradient>`,
        `<radialGradient id="gl${uid}" cx="0.12" cy="0.05" r="0.7"><stop offset="0" stop-color="${p.accent}" stop-opacity="0.22"/><stop offset="1" stop-color="${p.accent}" stop-opacity="0"/></radialGradient>`
      );
      shapes += `<rect width="${W}" height="${H}" fill="url(#bg${uid})"/><rect width="${W}" height="${H}" fill="url(#gl${uid})"/>`;
      const i = pad * 0.5;
      const L = 64 * s;
      const sw = 3 * s;
      const corner = (x: number, y: number, dx: number, dy: number) =>
        `<path d="M${x} ${y + dy * L} L${x} ${y} L${x + dx * L} ${y}" fill="none" stroke="${p.accent}" stroke-width="${sw}" stroke-linecap="square" opacity="0.9"/>`;
      shapes += corner(i, i, 1, 1) + corner(W - i, i, -1, 1) + corner(i, H - i, 1, -1) + corner(W - i, H - i, -1, -1);
      break;
    }
    case "daylight": {
      shapes += `<rect width="${W}" height="${H}" fill="${p.bg}"/>`;
      shapes += `<circle cx="${W * 0.92}" cy="${H * 0.32}" r="${W * 0.4}" fill="${p.accent}" opacity="0.1"/>`;
      shapes += `<rect x="0" y="0" width="${14 * s}" height="${H}" fill="${p.accent}"/>`;
      break;
    }
    case "festival": {
      defs.push(
        `<radialGradient id="bg${uid}" cx="0.5" cy="0.42" r="0.85"><stop offset="0" stop-color="${p.bg2}"/><stop offset="1" stop-color="${p.bg}"/></radialGradient>`
      );
      shapes += `<rect width="${W}" height="${H}" fill="url(#bg${uid})"/>`;
      const cx = W / 2;
      const cy = H * 0.42;
      const R = Math.max(W, H) * 1.3;
      let rays = "";
      for (let i = 0; i < 24; i += 2) {
        const a0 = (i * 15 * Math.PI) / 180;
        const a1 = ((i + 1) * 15 * Math.PI) / 180;
        rays += `<polygon points="${cx},${cy} ${r2(cx + R * Math.cos(a0))},${r2(cy + R * Math.sin(a0))} ${r2(cx + R * Math.cos(a1))},${r2(cy + R * Math.sin(a1))}" fill="${p.accent}" opacity="0.07"/>`;
      }
      shapes += rays;
      const star = (x: number, y: number, r: number) =>
        `<path d="M${x} ${y - r} Q${x} ${y} ${x + r} ${y} Q${x} ${y} ${x} ${y + r} Q${x} ${y} ${x - r} ${y} Q${x} ${y} ${x} ${y - r}Z" fill="${p.accent}" opacity="0.85"/>`;
      shapes +=
        star(W * 0.07, H * 0.135, 20 * s) + star(W * 0.93, H * 0.125, 15 * s) + star(W * 0.88, H * 0.6, 26 * s) + star(W * 0.12, H * 0.66, 14 * s);
      break;
    }
    case "editorial": {
      shapes += `<rect width="${W}" height="${H}" fill="${p.bg}"/>`;
      break;
    }
    case "bold": {
      defs.push(
        `<pattern id="st${uid}" width="${22 * s}" height="${22 * s}" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="${7 * s}" height="${22 * s}" fill="${p.ink}"/></pattern>`
      );
      shapes += `<rect width="${W}" height="${H}" fill="${p.bg}"/>`;
      shapes += `<rect x="${W * 0.64}" y="0" width="${W * 0.36}" height="${H * 0.075}" fill="url(#st${uid})"/>`;
      break;
    }
    case "card": {
      defs.push(
        `<linearGradient id="bg${uid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${p.bg}"/><stop offset="1" stop-color="${p.bg2}"/></linearGradient>`
      );
      shapes += `<rect width="${W}" height="${H}" fill="url(#bg${uid})"/>`;
      const m = pad * 0.42;
      shapes += `<rect x="${m}" y="${m}" width="${W - m * 2}" height="${H - m * 2}" rx="${30 * s}" fill="${surfaceColor(spec)}"/>`;
      break;
    }
  }

  // Pattern overlay (user selectable)
  const surfaceDark = luminance(surfaceColor(spec)) < 0.4;
  const pc = surfaceDark ? p.accent : p.ink;
  if (spec.pattern === "grid") {
    const g = 54 * s;
    defs.push(
      `<pattern id="pg${uid}" width="${g}" height="${g}" patternUnits="userSpaceOnUse"><path d="M ${g} 0 L 0 0 0 ${g}" fill="none" stroke="${pc}" stroke-width="${1.2 * s}" opacity="0.1"/></pattern>`
    );
    shapes += `<rect width="${W}" height="${H}" fill="url(#pg${uid})"/>`;
  } else if (spec.pattern === "dots") {
    const g = 34 * s;
    defs.push(
      `<pattern id="pd${uid}" width="${g}" height="${g}" patternUnits="userSpaceOnUse"><circle cx="${g / 2}" cy="${g / 2}" r="${2 * s}" fill="${pc}" opacity="0.14"/></pattern>`
    );
    shapes += `<rect width="${W}" height="${H}" fill="url(#pd${uid})"/>`;
  } else if (spec.pattern === "rays" && spec.template !== "festival") {
    const cx = W / 2;
    const cy = H * 0.42;
    const R = Math.max(W, H) * 1.3;
    for (let i = 0; i < 24; i += 2) {
      const a0 = (i * 15 * Math.PI) / 180;
      const a1 = ((i + 1) * 15 * Math.PI) / 180;
      shapes += `<polygon points="${cx},${cy} ${r2(cx + R * Math.cos(a0))},${r2(cy + R * Math.sin(a0))} ${r2(cx + R * Math.cos(a1))},${r2(cy + R * Math.sin(a1))}" fill="${pc}" opacity="0.06"/>`;
    }
  }

  return { defs: defs.join(""), shapes };
}

/* ───────────────────────── main renderer ───────────────────────── */

export function renderFlyerSvg(spec: FlyerSpec): string {
  const { w: W, h: H } = FORMATS[spec.format];
  const p = spec.palette;
  const b = spec.business;
  const st = STYLES[spec.template];
  const landscape = W > H * 1.3;
  const s = landscape ? 0.62 : W / 1080;
  const pad = Math.round(landscape ? 46 : 72 * s);
  const align = landscape ? "start" : st.align;
  const anchor = align === "middle" ? "middle" : "start";
  const hlHead = spec.template === "bold" ? "#c1121f" : p.accent;
  const textInk = p.ink;
  const uid = hash(JSON.stringify([spec.template, spec.pattern, spec.palette, spec.format]));
  const cw = W - pad * 2;
  const alignX = align === "middle" ? W / 2 : pad;

  const { defs, shapes } = backgroundLayer(spec, W, H, s, pad, uid);
  let out = "";

  /* header */
  const headerH = Math.round((landscape ? 52 : 68) * (landscape ? 1 : s));
  const logoD = headerH;
  const nameSize = Math.round((landscape ? 22 : 30) * (landscape ? 1 : s));
  const hasLogo = spec.show.logo;
  if (hasLogo) {
    const lx = pad;
    const ly = pad;
    if (b.logoDataUrl) {
      out += `<defs><clipPath id="lc${uid}"><circle cx="${lx + logoD / 2}" cy="${ly + logoD / 2}" r="${logoD / 2}"/></clipPath></defs>`;
      out += `<circle cx="${lx + logoD / 2}" cy="${ly + logoD / 2}" r="${logoD / 2}" fill="#ffffff"/>`;
      out += `<image href="${esc(b.logoDataUrl)}" xlink:href="${esc(b.logoDataUrl)}" x="${lx}" y="${ly}" width="${logoD}" height="${logoD}" preserveAspectRatio="xMidYMid slice" clip-path="url(#lc${uid})"/>`;
    } else {
      out += `<circle cx="${lx + logoD / 2}" cy="${ly + logoD / 2}" r="${logoD / 2}" fill="${p.accent}"/>`;
      out += plainText({
        text: initials(b.name),
        x: lx + logoD / 2,
        y: ly + logoD / 2 - logoD * 0.27,
        size: logoD * 0.42,
        fill: p.onAccent,
        weight: 800,
        font: st.bodyFont,
        anchor: "middle",
      });
    }
  }
  const nameX = pad + (hasLogo ? logoD + 16 * s : 0);
  const nameMaxW = cw * (landscape ? 0.5 : 0.62) - (hasLogo ? logoD : 0);
  out += plainText({
    text: oneLine(b.name || "Your business", nameMaxW, nameSize, 0.58).toUpperCase(),
    x: nameX,
    y: pad + (b.tagline ? headerH * 0.08 : headerH * 0.3),
    size: nameSize,
    fill: textInk,
    weight: 800,
    font: st.bodyFont,
    spacing: 1.2 * s,
  });
  if (b.tagline) {
    out += plainText({
      text: oneLine(b.tagline, nameMaxW, nameSize * 0.62, 0.5),
      x: nameX,
      y: pad + headerH * 0.08 + nameSize * 1.25,
      size: nameSize * 0.62,
      fill: p.muted,
      font: st.bodyFont,
    });
  }
  if (spec.show.area && spec.template !== "bold") {
    const area = (b.areas || "").split(",")[0]?.trim();
    if (area) {
      const label = spec.template === "controlroom" ? `REC · ${area.toUpperCase()}` : area.toUpperCase();
      const size = nameSize * 0.6;
      const rx = W - pad;
      out += plainText({
        text: label,
        x: rx,
        y: pad + headerH * 0.3,
        size,
        fill: p.muted,
        weight: 600,
        font: st.bodyFont,
        anchor: "end",
        spacing: 2 * s,
      });
      if (spec.template === "controlroom") {
        out += `<circle cx="${rx - label.length * size * 0.66 - 12 * s}" cy="${pad + headerH * 0.3 + size * 0.5}" r="${5 * s}" fill="#ff4d4d"/>`;
      }
    }
  }
  if (spec.template === "editorial") {
    const ry = pad + headerH + 12 * s;
    out += `<line x1="${pad}" y1="${ry}" x2="${W - pad}" y2="${ry}" stroke="${p.ink}" stroke-width="${2 * s}"/>`;
  }

  /* contacts */
  const contacts: { t: string; strong?: boolean }[] = [];
  if (spec.show.phone && b.phone) contacts.push({ t: b.phone, strong: true });
  if (spec.show.email && b.email) contacts.push({ t: b.email });
  if (spec.show.website && b.website) contacts.push({ t: b.website });
  if (spec.show.address && b.address) contacts.push({ t: b.address });
  if (spec.show.hours && b.hours) contacts.push({ t: b.hours });

  const footerInk = st.footerInk(p);
  const footerHi = st.footerHi(p);
  const ctaFill = st.ctaFill(p);
  const ctaInk = st.ctaInk(p);

  let bodyTop: number;
  let bodyBottom: number;
  let footerSvg = "";

  if (!landscape) {
    const footerH = Math.round(180 * s);
    const footerTop = Math.round(H - pad * 0.7 - footerH);
    bodyTop = pad + headerH + 26 * s;
    bodyBottom = footerTop - 24 * s;

    if (st.footer === "bar") {
      footerSvg += `<rect x="0" y="${footerTop - 24 * s}" width="${W}" height="${H - footerTop + 24 * s}" fill="${st.footerFill(p)}"/>`;
      if (spec.template === "controlroom")
        footerSvg += `<rect x="0" y="${footerTop - 24 * s}" width="${W}" height="${2 * s}" fill="${p.accent}" opacity="0.8"/>`;
    } else {
      footerSvg += `<line x1="${pad}" y1="${footerTop - 18 * s}" x2="${W - pad}" y2="${footerTop - 18 * s}" stroke="${p.muted}" stroke-width="${1.5 * s}" opacity="0.5"/>`;
    }

    const btnH = 72 * s;
    const ctaText = (spec.cta || "").trim();
    const ctaSize = 30 * s;
    const btnW = ctaText ? clamp(ctaText.length * ctaSize * 0.62 + 70 * s, 240 * s, cw * 0.5) : 0;

    if (align === "middle") {
      let y = footerTop;
      if (ctaText) {
        const bx = (W - btnW) / 2;
        footerSvg += `<rect x="${bx}" y="${y}" width="${btnW}" height="${btnH}" rx="${btnH / 2}" fill="${ctaFill}"/>`;
        footerSvg += plainText({ text: oneLine(ctaText, btnW - 30 * s, ctaSize, 0.62), x: W / 2, y: y + btnH / 2 - ctaSize * 0.42, size: ctaSize, fill: ctaInk, weight: 800, font: st.bodyFont, anchor: "middle" });
        y += btnH + 22 * s;
      }
      const l1 = contacts.filter((c) => c.strong || contacts.indexOf(c) < 2).slice(0, 3).map((c) => c.t).join("   ·   ");
      const rest = contacts.slice(contacts.filter((c) => c.strong || contacts.indexOf(c) < 2).slice(0, 3).length).map((c) => c.t).join("   ·   ");
      if (l1) footerSvg += plainText({ text: oneLine(l1, cw, 27 * s, 0.56), x: W / 2, y, size: 27 * s, fill: footerHi, weight: 700, font: st.bodyFont, anchor: "middle" });
      if (rest) footerSvg += plainText({ text: oneLine(rest, cw, 23 * s, 0.52), x: W / 2, y: y + 38 * s, size: 23 * s, fill: footerInk, font: st.bodyFont, anchor: "middle" });
    } else {
      if (ctaText) {
        const by = footerTop + (footerH - btnH) / 2;
        footerSvg += `<rect x="${pad}" y="${by}" width="${btnW}" height="${btnH}" rx="${14 * s}" fill="${ctaFill}"/>`;
        footerSvg += plainText({ text: oneLine(ctaText, btnW - 30 * s, ctaSize, 0.62), x: pad + btnW / 2, y: by + btnH / 2 - ctaSize * 0.42, size: ctaSize, fill: ctaInk, weight: 800, font: st.bodyFont, anchor: "middle" });
      }
      const maxW = cw - btnW - 40 * s;
      const rows: { t: string; strong: boolean }[] = [];
      contacts.forEach((c) => {
        const size = (c.strong ? 31 : 24) * s;
        const maxChars = Math.max(8, Math.floor(maxW / (size * (c.strong ? 0.6 : 0.54))));
        if (c.t.length <= maxChars) rows.push({ t: c.t, strong: !!c.strong });
        else {
          const ls = wrapWords(toWords(c.t, false), maxChars).slice(0, 2).map((l) => l.map((w) => w.t).join(" "));
          ls.forEach((t) => rows.push({ t, strong: !!c.strong }));
        }
      });
      const shown = rows.slice(0, 5);
      const lineH = (shown.length > 4 ? 31 : 36) * s;
      const startY = footerTop + (footerH - shown.length * lineH) / 2;
      shown.forEach((c, i) => {
        const size = (c.strong ? 31 : 24) * s;
        footerSvg += plainText({
          text: oneLine(c.t, maxW, size, c.strong ? 0.6 : 0.54),
          x: W - pad,
          y: startY + i * lineH + (c.strong ? 0 : 3 * s),
          size,
          fill: c.strong ? footerHi : footerInk,
          weight: c.strong ? 800 : 500,
          font: st.bodyFont,
          anchor: "end",
        });
      });
    }
  } else {
    const stripH = 62;
    const stripTop = H - stripH;
    bodyTop = pad + headerH + 14;
    bodyBottom = stripTop - 14;
    if (st.footer === "bar") {
      footerSvg += `<rect x="0" y="${stripTop}" width="${W}" height="${stripH}" fill="${st.footerFill(p)}"/>`;
    } else {
      footerSvg += `<line x1="${pad}" y1="${stripTop}" x2="${W - pad}" y2="${stripTop}" stroke="${p.muted}" stroke-width="1" opacity="0.5"/>`;
    }
    const line = contacts.map((c) => c.t).join("    ·    ");
    if (line)
      footerSvg += plainText({ text: oneLine(line, cw, 21, 0.54), x: pad, y: stripTop + 20, size: 21, fill: footerHi, weight: 600, font: st.bodyFont });
  }

  /* body */
  const bodyH = Math.max(40, bodyBottom - bodyTop);
  let body = "";

  const hasBadge = spec.show.badge && !!spec.badge.trim();
  const bulletList = spec.show.bullets ? spec.bullets.filter((x) => x.trim()).slice(0, 4) : [];

  if (!landscape) {
    const head = fit({
      text: spec.headline || "Your headline",
      maxW: cw,
      maxH: bodyH * 0.36,
      base: 124 * s,
      min: 42 * s,
      lh: 1.04,
      charW: st.headCharW,
      upper: st.headUpper,
    });
    const sub = spec.subhead.trim()
      ? fit({ text: spec.subhead, maxW: cw * (align === "middle" ? 0.86 : 0.92), maxH: bodyH * 0.11, base: 34 * s, min: 20 * s, lh: 1.3, charW: 0.54 })
      : { lines: [] as Word[][], size: 0, h: 0 };

    const badgeH = hasBadge ? Math.min(bodyH * 0.22, 240 * s) : 0;
    const bulletSpacing = bulletList.length ? Math.min(56 * s, (bodyH * 0.26) / bulletList.length) : 0;
    const bulletsH = bulletList.length * bulletSpacing;

    const items = [head.h > 0, sub.h > 0, badgeH > 0, bulletsH > 0].filter(Boolean).length;
    const sumH = head.h + sub.h + badgeH + bulletsH;
    const gap = clamp((bodyH - sumH) / (items + 1), 14 * s, 64 * s);
    let y = bodyTop + Math.max(0, (bodyH - sumH - gap * (items - 1)) / 2);

    body += textNode({
      lines: head.lines, x: alignX, y, size: head.size, fill: textInk, hl: hlHead,
      weight: st.headWeight, font: st.headFont, anchor, lh: 1.04, spacing: st.headUpper ? 0.5 * s : 0,
    });
    y += head.h + gap;

    if (sub.h > 0) {
      body += textNode({ lines: sub.lines, x: alignX, y, size: sub.size, fill: p.muted, hl: p.accent, weight: 500, font: st.bodyFont, anchor, lh: 1.3 });
      y += sub.h + gap;
    }

    if (badgeH > 0) {
      body += renderBadge({ spec, st, y, h: badgeH, pad, cw, W, s, align, uid });
      y += badgeH + gap;
    }

    bulletList.forEach((txt, i) => {
      const size = Math.min(32 * s, bulletSpacing * 0.62);
      const by = y + i * bulletSpacing;
      const label = oneLine(txt, cw - 54 * s, size, 0.52);
      if (align === "middle") {
        body += plainText({ text: `—  ${label}  —`, x: W / 2, y: by, size, fill: textInk, weight: 600, font: st.bodyFont, anchor: "middle" });
      } else {
        body += bulletMark(st.bullet, pad, by, size, p);
        body += plainText({ text: label, x: pad + size * 1.7, y: by, size, fill: textInk, weight: 600, font: st.bodyFont });
      }
    });
  } else {
    const colW = W * 0.55 - pad;
    const rightX = W * 0.62;
    const rightW = W - pad - rightX;

    const head = fit({ text: spec.headline || "Your headline", maxW: colW, maxH: bodyH * 0.5, base: 124 * s, min: 30, lh: 1.04, charW: st.headCharW, upper: st.headUpper });
    const sub = spec.subhead.trim()
      ? fit({ text: spec.subhead, maxW: colW, maxH: bodyH * 0.2, base: 34 * s, min: 15, lh: 1.3, charW: 0.54 })
      : { lines: [] as Word[][], size: 0, h: 0 };
    const btnH = 46;
    const ctaText = (spec.cta || "").trim();
    const ctaSize = 20;
    const btnW = ctaText ? clamp(ctaText.length * ctaSize * 0.62 + 44, 150, colW) : 0;
    const items = [head.h > 0, sub.h > 0, ctaText.length > 0].filter(Boolean).length;
    const sumH = head.h + sub.h + (ctaText ? btnH : 0);
    const gap = clamp((bodyH - sumH) / (items + 1), 10, 26);
    let y = bodyTop + Math.max(0, (bodyH - sumH - gap * (items - 1)) / 2);

    body += textNode({ lines: head.lines, x: pad, y, size: head.size, fill: textInk, hl: hlHead, weight: st.headWeight, font: st.headFont, anchor: "start", lh: 1.04 });
    y += head.h + gap;
    if (sub.h > 0) {
      body += textNode({ lines: sub.lines, x: pad, y, size: sub.size, fill: p.muted, hl: p.accent, weight: 500, font: st.bodyFont, anchor: "start", lh: 1.3 });
      y += sub.h + gap;
    }
    if (ctaText) {
      body += `<rect x="${pad}" y="${y}" width="${btnW}" height="${btnH}" rx="10" fill="${ctaFill}"/>`;
      body += plainText({ text: oneLine(ctaText, btnW - 20, ctaSize, 0.62), x: pad + btnW / 2, y: y + btnH / 2 - ctaSize * 0.42, size: ctaSize, fill: ctaInk, weight: 800, font: st.bodyFont, anchor: "middle" });
    }

    // right column
    const badgeH = hasBadge ? Math.min(bodyH * 0.5, 200) : 0;
    const bulletSpacing = bulletList.length ? Math.min(40, (bodyH * 0.42) / bulletList.length) : 0;
    const rItems = [badgeH > 0, bulletList.length > 0].filter(Boolean).length;
    const rSum = badgeH + bulletList.length * bulletSpacing;
    const rGap = clamp((bodyH - rSum) / (rItems + 1), 10, 28);
    let ry = bodyTop + Math.max(0, (bodyH - rSum - rGap * (rItems - 1)) / 2);
    if (badgeH > 0) {
      body += renderBadge({ spec, st, y: ry, h: badgeH, pad: rightX, cw: rightW, W: rightX * 2 + rightW, s, align: "start", uid, narrow: true });
      ry += badgeH + rGap;
    }
    bulletList.forEach((txt, i) => {
      const size = Math.min(22, bulletSpacing * 0.62);
      const by = ry + i * bulletSpacing;
      body += bulletMark(st.bullet, rightX, by, size, p);
      body += plainText({ text: oneLine(txt, rightW - size * 1.8, size, 0.52), x: rightX + size * 1.7, y: by, size, fill: textInk, weight: 600, font: st.bodyFont });
    });
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(spec.headline.replace(/\*/g, ""))}"><defs>${defs}</defs>${shapes}${footerSvg}${out}${body}</svg>`;
}

/* ───────────────────────── badge + bullets ───────────────────────── */

function bulletMark(kind: "check" | "dash", x: number, y: number, size: number, p: Palette) {
  const r = size * 0.5;
  const cx = x + r;
  const cy = y + size * 0.5;
  if (kind === "dash") return `<rect x="${x}" y="${cy - size * 0.06}" width="${size * 0.9}" height="${size * 0.12}" fill="${p.accent}"/>`;
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${p.accent}"/><path d="M${cx - r * 0.45} ${cy + r * 0.02} L${cx - r * 0.1} ${cy + r * 0.38} L${cx + r * 0.5} ${cy - r * 0.34}" fill="none" stroke="${p.onAccent}" stroke-width="${Math.max(1.6, size * 0.11)}" stroke-linecap="round" stroke-linejoin="round"/>`;
}

function renderBadge(o: {
  spec: FlyerSpec;
  st: Style;
  y: number;
  h: number;
  pad: number;
  cw: number;
  W: number;
  s: number;
  align: "start" | "middle";
  uid: string;
  narrow?: boolean;
}) {
  const { spec, st, y, h, pad, cw, W, s, align } = o;
  const p = spec.palette;
  const note = spec.badgeNote.trim();
  const middle = align === "middle";
  let out = "";
  const kind = st.badge;

  if (kind === "circle") {
    const d = middle ? h * (note ? 0.8 : 1) : h;
    const cx = middle ? W / 2 : pad + d / 2;
    const cy = y + d / 2;
    out += `<circle cx="${cx}" cy="${cy}" r="${d / 2 + 6 * s}" fill="none" stroke="${p.accent}" stroke-width="${2 * s}" stroke-dasharray="${6 * s} ${8 * s}" opacity="0.7"/>`;
    out += `<circle cx="${cx}" cy="${cy}" r="${d / 2}" fill="${p.accent}"/>`;
    const t = fit({ text: spec.badge, maxW: d * 0.74, maxH: d * 0.6, base: 44 * s, min: 14, lh: 1.05, charW: 0.6, upper: true });
    out += textNode({ lines: t.lines, x: cx, y: cy - t.h / 2, size: t.size, fill: p.onAccent, hl: p.onAccent, weight: 900, font: st.bodyFont, anchor: "middle", lh: 1.05 });
    if (note) {
      if (middle) {
        out += plainText({ text: oneLine(note, cw, 24 * s, 0.52), x: W / 2, y: y + d + 18 * s, size: 24 * s, fill: p.muted, font: st.bodyFont, anchor: "middle" });
      } else {
        const nx = pad + d + 34 * s;
        const nt = fit({ text: note, maxW: cw - d - 40 * s, maxH: d * 0.8, base: 28 * s, min: 13, lh: 1.3, charW: 0.54 });
        out += textNode({ lines: nt.lines, x: nx, y: cy - nt.h / 2, size: nt.size, fill: p.muted, hl: p.accent, weight: 500, font: st.bodyFont, anchor: "start", lh: 1.3 });
      }
    }
    return out;
  }

  const bh = Math.min(h * 0.62, 108 * s);
  const x = pad;
  const w = o.narrow ? cw : middle ? cw * 0.8 : cw;
  const bx = middle ? (W - w) / 2 : x;
  if (kind === "ribbon") {
    const n = 22 * s;
    out += `<polygon points="${bx},${y} ${bx + w},${y} ${bx + w - n},${y + bh / 2} ${bx + w},${y + bh} ${bx},${y + bh}" fill="${p.accent}"/>`;
  } else if (kind === "tag") {
    out += `<rect x="${bx}" y="${y}" width="${w}" height="${bh}" rx="${bh / 2}" fill="none" stroke="${p.accent}" stroke-width="${3 * s}"/>`;
  } else {
    out += `<rect x="${bx}" y="${y}" width="${w}" height="${bh}" fill="${p.accent}"/>`;
  }
  const textFill = kind === "tag" ? p.accent : p.onAccent;
  const t = fit({ text: spec.badge, maxW: w - 60 * s, maxH: bh * 0.74, base: 46 * s, min: 14, lh: 1.05, charW: 0.62, upper: true });
  out += textNode({ lines: t.lines, x: bx + w / 2, y: y + bh / 2 - t.h / 2, size: t.size, fill: textFill, hl: textFill, weight: 900, font: st.bodyFont, anchor: "middle", lh: 1.05, spacing: 1 * s });
  if (note) {
    out += plainText({ text: oneLine(note, w, 23 * s, 0.52), x: middle ? W / 2 : bx, y: y + bh + 14 * s, size: 23 * s, fill: p.muted, font: st.bodyFont, anchor: middle ? "middle" : "start" });
  }
  return out;
}

export function svgToDataUrl(svg: string) {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
