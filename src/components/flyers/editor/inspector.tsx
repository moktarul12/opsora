"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, Bookmark, CheckCircle2, Heart, MessageCircle, Send, ThumbsUp, Share2, XCircle, Check, CheckCheck } from "lucide-react";
import { FlyerPreview } from "@/components/flyers/flyer-preview";
import { designChecks } from "@/lib/flyers/checks";
import { buildCaption, type PromoChannel } from "@/lib/flyers/promote";
import { initials } from "@/lib/flyers/render";
import { FORMATS, type FlyerSpec } from "@/lib/flyers/types";
import { cn } from "@/lib/utils";

export type EditorTab = "design" | "content" | "business" | "promote";

const FIX_TAB: Record<string, EditorTab> = {
  head: "content",
  hl: "content",
  cta: "content",
  bul: "content",
  contact: "business",
  logo: "business",
  addr: "business",
  contrast: "design",
  btn: "design",
};

function Ring({ score }: { score: number }) {
  const r = 26;
  const c = 2 * Math.PI * r;
  const color = score >= 85 ? "#34d399" : score >= 65 ? "#c4a35a" : "#f87171";
  return (
    <div className="relative h-16 w-16 shrink-0">
      <svg viewBox="0 0 64 64" className="h-full w-full -rotate-90">
        <circle cx="32" cy="32" r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="6" />
        <circle cx="32" cy="32" r={r} fill="none" stroke={color} strokeWidth="6" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c - (c * score) / 100} style={{ transition: "stroke-dashoffset .5s ease, stroke .3s" }} />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center font-display text-lg">{score}</div>
    </div>
  );
}

function Review({ spec, onFix }: { spec: FlyerSpec; onFix: (t: EditorTab) => void }) {
  const { score, checks } = useMemo(() => designChecks(spec), [spec]);
  const issues = checks.filter((c) => c.level !== "ok");
  const verdict = score >= 90 ? "Ready to send" : score >= 70 ? "Nearly there" : "Needs work";
  return (
    <div className="px-4 py-4">
      <div className="flex items-center gap-4">
        <Ring score={score} />
        <div>
          <div className="font-display text-xl leading-tight">{verdict}</div>
          <div className="mt-0.5 text-xs text-white/45">
            {issues.length === 0 ? "Every check passes." : `${issues.length} thing${issues.length > 1 ? "s" : ""} to look at.`}
          </div>
        </div>
      </div>
      <ul className="mt-4 space-y-1.5">
        {[...issues, ...checks.filter((c) => c.level === "ok")].map((c) => (
          <li key={c.id} className="flex items-start gap-2.5 rounded-lg bg-white/[0.03] px-3 py-2">
            {c.level === "ok" ? <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-emerald-400" /> : c.level === "warn" ? <AlertTriangle size={14} className="mt-0.5 shrink-0 text-[var(--signal)]" /> : <XCircle size={14} className="mt-0.5 shrink-0 text-red-400" />}
            <div className="min-w-0 flex-1">
              <div className="text-[12px] font-medium leading-snug">{c.label}</div>
              <div className="text-[11px] leading-snug text-white/40">{c.hint}</div>
            </div>
            {c.level !== "ok" && FIX_TAB[c.id] && (
              <button type="button" onClick={() => onFix(FIX_TAB[c.id])} className="shrink-0 text-[11px] text-[var(--signal)] hover:underline">
                Fix
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ───────────────────────── in-context frames ───────────────────────── */

function Avatar({ spec, size = 28 }: { spec: FlyerSpec; size?: number }) {
  const b = spec.business;
  return b.logoDataUrl ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={b.logoDataUrl} alt="" className="rounded-full object-cover" style={{ width: size, height: size }} />
  ) : (
    <span className="flex items-center justify-center rounded-full font-bold text-white" style={{ width: size, height: size, background: spec.palette.accent, color: spec.palette.onAccent, fontSize: size * 0.4 }}>
      {initials(b.name)}
    </span>
  );
}

function Cropped({ spec, min, max }: { spec: FlyerSpec; min: number; max: number }) {
  const { w, h } = FORMATS[spec.format];
  const ratio = Math.min(max, Math.max(min, w / h));
  return (
    <div className="flex items-center justify-center overflow-hidden bg-neutral-200" style={{ aspectRatio: `${ratio}` }}>
      <div className="w-full shrink-0">
        <FlyerPreview spec={spec} />
      </div>
    </div>
  );
}

function Warn({ children }: { children: React.ReactNode }) {
  return (
    <div className="mb-3 flex items-start gap-2 rounded-lg border border-[var(--signal)]/25 bg-[var(--signal)]/[0.07] px-3 py-2 text-[11px] leading-snug text-white/70">
      <AlertTriangle size={12} className="mt-0.5 shrink-0 text-[var(--signal)]" />
      <span>{children}</span>
    </div>
  );
}

function Instagram({ spec }: { spec: FlyerSpec }) {
  const caption = buildCaption("instagram", spec);
  const tall = spec.format === "story" || spec.format === "a4";
  return (
    <>
      {tall && <Warn>The Instagram feed crops to 4:5, so the top and bottom of this flyer are cut. Switch to Portrait or Square for the feed.</Warn>}
      <div className="overflow-hidden rounded-xl bg-white text-black shadow-lg">
        <div className="flex items-center gap-2 px-3 py-2">
          <Avatar spec={spec} />
          <div className="leading-tight">
            <div className="text-[11px] font-semibold">{spec.business.name.toLowerCase().replace(/\s+/g, "")}</div>
            <div className="text-[10px] text-neutral-500">Bengaluru</div>
          </div>
        </div>
        <Cropped spec={spec} min={0.8} max={1.91} />
        <div className="flex items-center gap-3 px-3 pt-2.5">
          <Heart size={17} />
          <MessageCircle size={17} />
          <Send size={17} />
          <Bookmark size={17} className="ml-auto" />
        </div>
        <p className="line-clamp-3 px-3 pb-3 pt-1.5 text-[11px] leading-snug">
          <b>{spec.business.name.toLowerCase().replace(/\s+/g, "")}</b> {caption.split("\n").filter(Boolean).slice(0, 3).join(" ")}
        </p>
      </div>
    </>
  );
}

function Facebook({ spec }: { spec: FlyerSpec }) {
  const caption = buildCaption("facebook", spec);
  const tall = spec.format === "story" || spec.format === "a4";
  return (
    <>
      {tall && <Warn>Tall images are cropped in the Facebook feed. Square or Portrait show best.</Warn>}
      <div className="overflow-hidden rounded-xl bg-white text-black shadow-lg">
        <div className="flex items-center gap-2 px-3 py-2.5">
          <Avatar spec={spec} size={32} />
          <div className="leading-tight">
            <div className="text-[12px] font-semibold">{spec.business.name}</div>
            <div className="text-[10px] text-neutral-500">Just now · Public</div>
          </div>
        </div>
        <p className="line-clamp-4 whitespace-pre-line px-3 pb-2 text-[11px] leading-snug">{caption}</p>
        <Cropped spec={spec} min={0.67} max={1.91} />
        <div className="flex items-center justify-around border-t border-neutral-200 py-2 text-[11px] text-neutral-600">
          <span className="inline-flex items-center gap-1"><ThumbsUp size={13} /> Like</span>
          <span className="inline-flex items-center gap-1"><MessageCircle size={13} /> Comment</span>
          <span className="inline-flex items-center gap-1"><Share2 size={13} /> Share</span>
        </div>
      </div>
    </>
  );
}

function LinkedIn({ spec }: { spec: FlyerSpec }) {
  const caption = buildCaption("linkedin", spec);
  return (
    <div className="overflow-hidden rounded-xl bg-white text-black shadow-lg">
      <div className="flex items-center gap-2 px-3 py-2.5">
        <Avatar spec={spec} size={34} />
        <div className="leading-tight">
          <div className="text-[12px] font-semibold">{spec.business.name}</div>
          <div className="text-[10px] text-neutral-500">Company · Promoted by you</div>
        </div>
      </div>
      <p className="line-clamp-4 whitespace-pre-line px-3 pb-2 text-[11px] leading-snug">{caption}</p>
      <Cropped spec={spec} min={0.8} max={1.91} />
      <div className="flex items-center justify-around border-t border-neutral-200 py-2 text-[11px] text-neutral-600">
        <span>Like</span>
        <span>Comment</span>
        <span>Repost</span>
        <span>Send</span>
      </div>
    </div>
  );
}

function WhatsApp({ spec }: { spec: FlyerSpec }) {
  const caption = buildCaption("whatsapp", spec);
  return (
    <div className="rounded-xl p-3 shadow-lg" style={{ background: "#e5ddd5" }}>
      <div className="ml-auto max-w-[88%] rounded-lg rounded-tr-none p-1 text-black shadow" style={{ background: "#d9fdd3" }}>
        <div className="overflow-hidden rounded-md">
          <Cropped spec={spec} min={0.6} max={1.91} />
        </div>
        <p className="whitespace-pre-line px-1.5 pb-1 pt-1.5 text-[11px] leading-snug">{caption.replace(/\*(.+?)\*/g, "$1")}</p>
        <div className="flex items-center justify-end gap-1 px-1.5 pb-0.5 text-[9px] text-neutral-500">
          10:42 <CheckCheck size={11} className="text-sky-500" />
        </div>
      </div>
    </div>
  );
}

function EmailMock({ spec }: { spec: FlyerSpec }) {
  const tall = spec.format === "story" || spec.format === "a4";
  const subject = spec.headline.replace(/\*/g, "");
  return (
    <>
      {tall && <Warn>Tall flyers become tiny in an inbox. Use Banner or Square when emailing.</Warn>}
      <div className="overflow-hidden rounded-xl bg-white text-black shadow-lg">
        <div className="flex items-center gap-2 border-b border-neutral-200 px-3 py-2">
          <Avatar spec={spec} size={26} />
          <div className="min-w-0 leading-tight">
            <div className="flex items-center gap-1 truncate text-[11px] font-semibold">{spec.business.name} <Check size={10} className="text-emerald-600" /></div>
            <div className="truncate text-[11px] font-medium">{subject}</div>
            <div className="truncate text-[10px] text-neutral-500">{spec.subhead}</div>
          </div>
        </div>
        <div className="bg-neutral-100 p-3">
          <div className="overflow-hidden rounded-md bg-white shadow-sm">
            <FlyerPreview spec={spec} />
            <div className="px-3 py-3 text-center">
              <div className="text-[11px] text-neutral-700">{spec.subhead}</div>
              <span className="mt-2 inline-block rounded px-3 py-1.5 text-[11px] font-semibold" style={{ background: spec.palette.accent, color: spec.palette.onAccent }}>
                {spec.cta || "Call us"}
              </span>
              <div className="mt-3 text-[9px] text-neutral-400">{spec.business.name} · Unsubscribe</div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

const CONTEXTS: { id: PromoChannel; label: string }[] = [
  { id: "instagram", label: "Instagram" },
  { id: "facebook", label: "Facebook" },
  { id: "whatsapp", label: "WhatsApp" },
  { id: "email", label: "Email" },
  { id: "linkedin", label: "LinkedIn" },
];

function InContext({ spec }: { spec: FlyerSpec }) {
  const [ctx, setCtx] = useState<PromoChannel>("instagram");
  return (
    <div className="px-4 py-4">
      <div className="mb-3 flex flex-wrap gap-1.5">
        {CONTEXTS.map((c) => (
          <button key={c.id} type="button" onClick={() => setCtx(c.id)} aria-pressed={ctx === c.id} className={cn("rounded-full border px-2.5 py-1 text-[11px] transition", ctx === c.id ? "border-[var(--signal)]/60 bg-[var(--signal)]/12 text-[var(--signal)]" : "border-white/10 text-white/55 hover:text-white")}>
            {c.label}
          </button>
        ))}
      </div>
      {ctx === "instagram" && <Instagram spec={spec} />}
      {ctx === "facebook" && <Facebook spec={spec} />}
      {ctx === "linkedin" && <LinkedIn spec={spec} />}
      {ctx === "whatsapp" && <WhatsApp spec={spec} />}
      {ctx === "email" && <EmailMock spec={spec} />}
      <p className="mt-3 text-[11px] leading-snug text-white/35">How people will actually see it, with the caption Opsora would draft. Mock-ups, not live posts.</p>
    </div>
  );
}

export function Inspector({ spec, onFix }: { spec: FlyerSpec; onFix: (t: EditorTab) => void }) {
  const [tab, setTab] = useState<"review" | "context">("review");
  const { score } = useMemo(() => designChecks(spec), [spec]);
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex shrink-0 border-b border-white/[0.06]">
        {[
          { id: "review" as const, label: "Review", badge: String(score) },
          { id: "context" as const, label: "In context" },
        ].map((t) => (
          <button key={t.id} type="button" onClick={() => setTab(t.id)} className={cn("flex-1 border-b-2 px-3 py-3 text-xs font-medium transition", tab === t.id ? "border-[var(--signal)] text-[var(--signal)]" : "border-transparent text-white/50 hover:text-white")}>
            {t.label}
            {t.badge && <span className="ml-1.5 rounded bg-white/8 px-1.5 py-0.5 text-[10px] text-white/60">{t.badge}</span>}
          </button>
        ))}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">{tab === "review" ? <Review spec={spec} onFix={onFix} /> : <InContext spec={spec} />}</div>
    </div>
  );
}
