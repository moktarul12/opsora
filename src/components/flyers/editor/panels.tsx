"use client";

import { useRef, useState, useTransition, useDeferredValue } from "react";
import Link from "next/link";
import { format } from "date-fns";
import {
  Plus,
  X,
  Sparkles,
  Highlighter,
  Upload,
  Trash2,
  Camera,
  BriefcaseBusiness,
  Globe2,
  MessageCircle,
  Mail,
  Download,
  Printer,
  Copy,
  Check,
  ArrowUp,
  Wand2,
} from "lucide-react";
import { FlyerPreview } from "@/components/flyers/flyer-preview";
import { Chip, Field, Section, Switch, inputCls } from "@/components/flyers/editor/ui";
import { downloadBlob, fileSlug, fileToLogoDataUrl, flyerPngBlob, flyerSvgBlob, printFlyer } from "@/components/flyers/editor/export";
import { applyTemplate, mergeBusiness, PALETTE_PRESETS, type CopyVariant } from "@/lib/flyers/copy";
import { parseBusinessInfo } from "@/lib/flyers/parse";
import { buildCaption, PROMO_CHANNELS, WAVES, waveDate, whatsappLink, type PromoChannel } from "@/lib/flyers/promote";
import { bestOn, luminance } from "@/lib/flyers/render";
import {
  FORMATS,
  TEMPLATE_META,
  type FlyerBusiness,
  type FlyerSpec,
  type FormatId,
  type Pattern,
  type TemplateId,
} from "@/lib/flyers/types";
import { aiCopyAction, promoteFlyerAction, saveBusinessKitAction } from "@/lib/actions/flyer-actions";
import { cn } from "@/lib/utils";

export type ConnMode = "live" | "demo" | "disconnected";

export type PanelCtx = {
  spec: FlyerSpec;
  update: (fn: (s: FlyerSpec) => FlyerSpec, key?: string) => void;
  brandAccent: string | null;
  flyerId: string;
  title: string;
  social: Record<"facebook" | "instagram" | "linkedin", ConnMode>;
  email: { connected: boolean; fromEmail?: string };
  notify: (msg: string) => void;
};

function shade(hex: string, amt: number) {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
  const mix = (c: number) => Math.round(amt >= 0 ? c + (255 - c) * amt : c * (1 + amt));
  const r = mix((n >> 16) & 255);
  const g = mix((n >> 8) & 255);
  const b = mix(n & 255);
  return `#${[r, g, b].map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, "0")).join("")}`;
}

/* ───────────────────────── DESIGN ───────────────────────── */

export function DesignPanel({ ctx }: { ctx: PanelCtx }) {
  const { spec, update, brandAccent } = ctx;
  const deferred = useDeferredValue(spec);
  const p = spec.palette;

  return (
    <>
      <Section title="Look" hint="Your words stay. Only the design changes.">
        <div className="grid grid-cols-3 gap-2">
          {(Object.keys(TEMPLATE_META) as TemplateId[]).map((t) => {
            const preview = applyTemplate({ ...deferred, format: "square" }, t, brandAccent);
            return (
              <button
                key={t}
                type="button"
                onClick={() => update((s) => applyTemplate(s, t, brandAccent))}
                aria-pressed={spec.template === t}
                title={TEMPLATE_META[t].blurb}
                className={cn(
                  "group rounded-lg border p-1 text-left transition",
                  spec.template === t ? "border-[var(--signal)] bg-[var(--signal)]/10" : "border-white/8 hover:border-white/25"
                )}
              >
                <FlyerPreview spec={preview} className="rounded-[4px]" />
                <div className="px-0.5 pb-0.5 pt-1 text-[10px] text-white/60 group-hover:text-white">{TEMPLATE_META[t].label}</div>
              </button>
            );
          })}
        </div>
      </Section>

      <Section title="Size" hint={FORMATS[spec.format].hint}>
        <div className="flex flex-wrap gap-1.5">
          {(Object.keys(FORMATS) as FormatId[]).map((f) => (
            <Chip key={f} active={spec.format === f} onClick={() => update((s) => ({ ...s, format: f }))} title={FORMATS[f].hint}>
              {FORMATS[f].label} <span className="text-white/35">{FORMATS[f].short}</span>
            </Chip>
          ))}
        </div>
      </Section>

      <Section
        title="Colour"
        action={
          <button
            type="button"
            className="text-[11px] text-white/40 hover:text-[var(--signal)]"
            onClick={() => update((s) => applyTemplate(s, s.template, brandAccent))}
          >
            Reset
          </button>
        }
      >
        <div className="mb-3 flex flex-wrap gap-2">
          {PALETTE_PRESETS.map((c) => (
            <button
              key={c.accent}
              type="button"
              title={c.name}
              aria-label={c.name}
              onClick={() =>
                update((s) => ({
                  ...s,
                  palette: { ...s.palette, accent: c.accent, onAccent: bestOn(c.accent) },
                }))
              }
              className={cn("h-7 w-7 rounded-full border-2 transition", p.accent.toLowerCase() === c.accent ? "border-white" : "border-transparent hover:border-white/40")}
              style={{ background: c.accent }}
            />
          ))}
        </div>
        <div className="grid grid-cols-3 gap-2">
          {[
            { k: "accent", label: "Accent", value: p.accent },
            { k: "bg", label: "Background", value: p.bg },
            { k: "ink", label: "Text", value: p.ink },
          ].map((c) => (
            <label key={c.k} className="block">
              <span className="mb-1 block text-[11px] text-white/45">{c.label}</span>
              <span className="flex items-center gap-2 rounded-lg border border-white/10 bg-black/30 p-1.5">
                <input
                  type="color"
                  value={c.value}
                  onChange={(e) => {
                    const v = e.target.value;
                    update(
                      (s) => ({
                        ...s,
                        palette:
                          c.k === "accent"
                            ? { ...s.palette, accent: v, onAccent: bestOn(v) }
                            : c.k === "bg"
                              ? { ...s.palette, bg: v, bg2: shade(v, luminance(v) > 0.4 ? -0.06 : 0.1) }
                              : { ...s.palette, ink: v },
                      }),
                      `color-${c.k}`
                    );
                  }}
                  className="h-6 w-6 cursor-pointer rounded border-0 bg-transparent p-0"
                />
                <span className="font-mono text-[10px] uppercase text-white/45">{c.value}</span>
              </span>
            </label>
          ))}
        </div>
      </Section>

      <Section title="Texture">
        <div className="flex flex-wrap gap-1.5">
          {(["none", "grid", "dots", "rays"] as Pattern[]).map((pt) => (
            <Chip key={pt} active={spec.pattern === pt} onClick={() => update((s) => ({ ...s, pattern: pt }))}>
              {pt === "none" ? "Plain" : pt[0].toUpperCase() + pt.slice(1)}
            </Chip>
          ))}
        </div>
      </Section>
    </>
  );
}

/* ───────────────────────── CONTENT ───────────────────────── */

export function ContentPanel({ ctx }: { ctx: PanelCtx }) {
  const { spec, update } = ctx;
  const headRef = useRef<HTMLTextAreaElement>(null);
  const [ideas, setIdeas] = useState<{ mode: "live" | "local"; variants: CopyVariant[] } | null>(null);
  const [pending, start] = useTransition();

  const highlight = () => {
    const el = headRef.current;
    if (!el) return;
    const { selectionStart: a, selectionEnd: b } = el;
    if (a === b) {
      ctx.notify("Select the words you want to highlight first");
      return;
    }
    const v = spec.headline;
    const selected = v.slice(a, b);
    const next = selected.includes("*") ? v.slice(0, a) + selected.replace(/\*/g, "") + v.slice(b) : v.slice(0, a) + "*" + selected.trim() + "*" + v.slice(b);
    update((s) => ({ ...s, headline: next }));
  };

  const bullets = spec.bullets;
  const setBullet = (i: number, v: string) => update((s) => ({ ...s, bullets: s.bullets.map((x, j) => (j === i ? v : x)) }), `bullet-${i}`);

  return (
    <>
      <Section title="Message">
        <Field
          label="Headline"
          right={
            <button type="button" onClick={highlight} className="inline-flex items-center gap-1 text-[11px] text-[var(--signal)] hover:underline">
              <Highlighter size={11} /> Highlight selection
            </button>
          }
        >
          <textarea
            ref={headRef}
            rows={3}
            className={cn(inputCls, "resize-none font-medium")}
            value={spec.headline}
            maxLength={160}
            onChange={(e) => update((s) => ({ ...s, headline: e.target.value }), "headline")}
          />
        </Field>
        <p className="-mt-1 mb-3 text-[11px] text-white/35">Words in *stars* are drawn in your accent colour.</p>
        <Field label="Supporting line">
          <textarea rows={3} className={cn(inputCls, "resize-none")} value={spec.subhead} maxLength={300} onChange={(e) => update((s) => ({ ...s, subhead: e.target.value }), "subhead")} />
        </Field>
        <Field label="Button text">
          <input className={inputCls} value={spec.cta} maxLength={40} onChange={(e) => update((s) => ({ ...s, cta: e.target.value }), "cta")} placeholder="Call for a free quote" />
        </Field>

        <button
          type="button"
          disabled={pending}
          onClick={() =>
            start(async () => {
              const res = await aiCopyAction(spec);
              setIdeas(res);
            })
          }
          className="mt-1 flex w-full items-center justify-center gap-2 rounded-lg border border-[var(--signal)]/30 bg-[var(--signal)]/[0.08] px-3 py-2 text-sm text-[var(--signal)] transition hover:bg-[var(--signal)]/15 disabled:opacity-60"
        >
          <Sparkles size={14} /> {pending ? "Thinking of angles…" : "Rewrite from 3 angles"}
        </button>

        {ideas && (
          <div className="mt-3 space-y-2">
            <p className="text-[11px] text-white/40">
              {ideas.mode === "live" ? "Written by your connected AI model." : "Opsora's built-in angles. Connect a model in Settings for fresh, tailored copy."}
            </p>
            {ideas.variants.map((v) => (
              <button
                key={v.angle}
                type="button"
                onClick={() => {
                  update((s) => ({ ...s, headline: v.headline, subhead: v.subhead, cta: v.cta || s.cta }));
                  ctx.notify(`Applied the ${v.angle.toLowerCase()} angle`);
                }}
                className="block w-full rounded-lg border border-white/10 bg-white/[0.03] p-3 text-left transition hover:border-[var(--signal)]/50"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--signal)]">{v.angle}</span>
                  <span className="text-[10px] text-white/35">Use this</span>
                </div>
                <div className="mt-1 text-[13px] font-medium leading-snug">{v.headline.replace(/\*/g, "")}</div>
                <div className="mt-1 line-clamp-2 text-[11px] text-white/50">{v.subhead}</div>
                {v.why && <div className="mt-1.5 text-[10px] italic text-white/35">{v.why}</div>}
              </button>
            ))}
          </div>
        )}
      </Section>

      <Section
        title="Offer badge"
        action={<Switch checked={spec.show.badge} onChange={(v) => update((s) => ({ ...s, show: { ...s.show, badge: v } }))} label="badge" />}
      >
        <div className={cn("space-y-3", !spec.show.badge && "pointer-events-none opacity-40")}>
          <Field label="Badge text">
            <input className={inputCls} value={spec.badge} maxLength={40} onChange={(e) => update((s) => ({ ...s, badge: e.target.value }), "badge")} placeholder="20% OFF" />
          </Field>
          <Field label="Small print">
            <input className={inputCls} value={spec.badgeNote} maxLength={80} onChange={(e) => update((s) => ({ ...s, badgeNote: e.target.value }), "badgenote")} placeholder="Valid this month only" />
          </Field>
        </div>
      </Section>

      <Section
        title="Proof points"
        hint="Three short bullets beat a paragraph. Four are shown at most."
        action={<Switch checked={spec.show.bullets} onChange={(v) => update((s) => ({ ...s, show: { ...s.show, bullets: v } }))} label="bullets" />}
      >
        <div className={cn("space-y-2", !spec.show.bullets && "pointer-events-none opacity-40")}>
          {bullets.map((b, i) => (
            <div key={i} className="flex items-center gap-1.5">
              <input className={inputCls} value={b} maxLength={80} onChange={(e) => setBullet(i, e.target.value)} placeholder={`Point ${i + 1}`} />
              <button
                type="button"
                disabled={i === 0}
                aria-label="Move up"
                onClick={() =>
                  update((s) => {
                    const a = [...s.bullets];
                    [a[i - 1], a[i]] = [a[i], a[i - 1]];
                    return { ...s, bullets: a };
                  })
                }
                className="rounded-md p-1.5 text-white/35 hover:bg-white/8 hover:text-white disabled:opacity-20"
              >
                <ArrowUp size={13} />
              </button>
              <button type="button" aria-label="Remove" onClick={() => update((s) => ({ ...s, bullets: s.bullets.filter((_, j) => j !== i) }))} className="rounded-md p-1.5 text-white/35 hover:bg-white/8 hover:text-red-300">
                <X size={13} />
              </button>
            </div>
          ))}
          {bullets.length < 4 && (
            <button type="button" onClick={() => update((s) => ({ ...s, bullets: [...s.bullets, ""] }))} className="inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-xs text-white/55 hover:bg-white/8 hover:text-white">
              <Plus size={12} /> Add a point
            </button>
          )}
        </div>
      </Section>
    </>
  );
}

/* ───────────────────────── BUSINESS ───────────────────────── */

type ShowKey = keyof FlyerSpec["show"];

export function BusinessPanel({ ctx }: { ctx: PanelCtx }) {
  const { spec, update } = ctx;
  const b = spec.business;
  const [pasted, setPasted] = useState("");
  const [found, setFound] = useState<string[] | null>(null);
  const [saving, startSave] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);

  const setB = (k: keyof FlyerBusiness, v: string) => update((s) => ({ ...s, business: { ...s.business, [k]: v } }), `biz-${k}`);

  const fill = () => {
    const parsed = parseBusinessInfo(pasted);
    update((s) => ({
      ...s,
      business: mergeBusiness(s.business, parsed.business),
      bullets: parsed.bullets.length ? parsed.bullets.slice(0, 4) : s.bullets,
      show: { ...s.show, bullets: parsed.bullets.length ? true : s.show.bullets },
      badgeNote: parsed.offer && parsed.offer.length <= 80 ? parsed.offer : s.badgeNote,
    }));
    setFound(parsed.found.concat(parsed.bullets.length ? [`${parsed.bullets.length} bullets`] : []));
    if (!parsed.found.length && !parsed.bullets.length) ctx.notify("Nothing recognised. Put each detail on its own line.");
  };

  const rows: { label: string; key: keyof FlyerBusiness; show?: ShowKey; placeholder: string; multiline?: boolean }[] = [
    { label: "Business name", key: "name", placeholder: "Your business" },
    { label: "Tagline", key: "tagline", placeholder: "What you do, in six words" },
    { label: "Phone", key: "phone", show: "phone", placeholder: "+91 98450 12345" },
    { label: "Email", key: "email", show: "email", placeholder: "hello@yourbusiness.in" },
    { label: "Website", key: "website", show: "website", placeholder: "yourbusiness.in" },
    { label: "Address", key: "address", show: "address", placeholder: "Street, area, city, PIN", multiline: true },
    { label: "Opening hours", key: "hours", show: "hours", placeholder: "Mon–Sat 9am–7pm" },
    { label: "Areas you serve", key: "areas", show: "area", placeholder: "HSR Layout, Koramangala" },
  ];

  return (
    <>
      <Section title="Paste & fill" hint="Drop in a visiting card, WhatsApp bio or website footer. We find the details.">
        <textarea rows={4} value={pasted} onChange={(e) => setPasted(e.target.value)} className={cn(inputCls, "resize-y")} placeholder={"Acme Security\nCall 98450 12345\n14, 2nd Cross, HSR Layout"} />
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <button type="button" onClick={fill} disabled={!pasted.trim()} className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--signal)] px-3 py-1.5 text-xs font-medium text-[var(--ink)] disabled:opacity-40">
            <Wand2 size={12} /> Fill the flyer
          </button>
          {found && found.length > 0 && (
            <span className="text-[11px] text-emerald-300">Updated: {found.join(", ")}</span>
          )}
        </div>
      </Section>

      <Section title="Logo" hint="Saved to your brand kit and used on every flyer.">
        <div className="flex items-center gap-3">
          <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-full border border-white/10 bg-white/5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {b.logoDataUrl ? <img src={b.logoDataUrl} alt="Logo" className="h-full w-full object-cover" /> : <span className="text-xs text-white/35">None</span>}
          </div>
          <div className="flex flex-wrap gap-2">
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/svg+xml"
              className="hidden"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (!f) return;
                try {
                  const url = await fileToLogoDataUrl(f);
                  update((s) => ({ ...s, business: { ...s.business, logoDataUrl: url }, show: { ...s.show, logo: true } }));
                  await saveBusinessKitAction({ logoDataUrl: url });
                  ctx.notify("Logo saved to your brand kit");
                } catch (err) {
                  ctx.notify(err instanceof Error ? err.message : "Could not use that image");
                }
              }}
            />
            <button type="button" onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/5 px-3 py-1.5 text-xs hover:bg-white/10">
              <Upload size={12} /> {b.logoDataUrl ? "Replace" : "Upload logo"}
            </button>
            {b.logoDataUrl && (
              <button type="button" onClick={() => update((s) => ({ ...s, business: { ...s.business, logoDataUrl: undefined } }))} className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs text-white/45 hover:text-red-300">
                <Trash2 size={12} /> Hide
              </button>
            )}
          </div>
        </div>
        <label className="mt-3 flex items-center justify-between text-xs text-white/55">
          Show logo on flyer
          <Switch checked={spec.show.logo} onChange={(v) => update((s) => ({ ...s, show: { ...s.show, logo: v } }))} label="logo" />
        </label>
      </Section>

      <Section
        title="Details"
        hint="Toggle what appears on this flyer."
        action={
          <button
            type="button"
            disabled={saving}
            onClick={() =>
              startSave(async () => {
                await saveBusinessKitAction(spec.business);
                ctx.notify("Saved as your default business details");
              })
            }
            className="text-[11px] text-[var(--signal)] hover:underline disabled:opacity-50"
          >
            {saving ? "Saving…" : "Save as default"}
          </button>
        }
      >
        {rows.map((r) => (
          <Field key={r.key} label={r.label} right={r.show ? <Switch checked={spec.show[r.show]} onChange={(v) => update((s) => ({ ...s, show: { ...s.show, [r.show as ShowKey]: v } }))} label={r.label.toLowerCase()} /> : undefined}>
            {r.multiline ? (
              <textarea rows={2} className={cn(inputCls, "resize-none", r.show && !spec.show[r.show] && "opacity-45")} value={(b[r.key] as string) || ""} placeholder={r.placeholder} onChange={(e) => setB(r.key, e.target.value)} />
            ) : (
              <input className={cn(inputCls, r.show && !spec.show[r.show] && "opacity-45")} value={(b[r.key] as string) || ""} placeholder={r.placeholder} onChange={(e) => setB(r.key, e.target.value)} />
            )}
          </Field>
        ))}
      </Section>
    </>
  );
}

/* ───────────────────────── PROMOTE ───────────────────────── */

const CHANNEL_ICON: Record<PromoChannel, React.ComponentType<{ size?: number; className?: string }>> = {
  facebook: Globe2,
  instagram: Camera,
  linkedin: BriefcaseBusiness,
  whatsapp: MessageCircle,
  email: Mail,
};

const modeBadge = (m: ConnMode) =>
  m === "live" ? (
    <span className="rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[10px] text-emerald-300">Live</span>
  ) : m === "demo" ? (
    <span className="rounded-full bg-[var(--signal)]/15 px-1.5 py-0.5 text-[10px] text-[var(--signal)]">Demo link</span>
  ) : (
    <span className="rounded-full bg-white/8 px-1.5 py-0.5 text-[10px] text-white/45">Not linked</span>
  );

export function PromotePanel({ ctx }: { ctx: PanelCtx }) {
  const { spec, flyerId } = ctx;
  const social = (["facebook", "instagram", "linkedin"] as const).filter(() => true);
  const [picked, setPicked] = useState<Set<string>>(new Set(["facebook", "instagram"]));
  const [plan, setPlan] = useState<"single" | "waves">("waves");
  const [result, setResult] = useState<{ ok: boolean; created: number; error?: string } | null>(null);
  const [pending, start] = useTransition();
  const [copied, setCopied] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const toggle = (id: string) =>
    setPicked((p) => {
      const n = new Set(p);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  const waves = plan === "waves" ? WAVES : WAVES.slice(0, 1);
  const total = picked.size * waves.length;
  const now = new Date();

  const copy = async (key: PromoChannel) => {
    await navigator.clipboard.writeText(buildCaption(key, spec));
    setCopied(key);
    setTimeout(() => setCopied(null), 1600);
  };

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      ctx.notify(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Section title="Post on social" hint="Opsora drafts one caption per channel and queues them for your approval. Nothing goes out until you approve.">
        <div className="space-y-2">
          {social.map((id) => {
            const ch = PROMO_CHANNELS.find((c) => c.id === id)!;
            const Icon = CHANNEL_ICON[id];
            const on = picked.has(id);
            return (
              <button key={id} type="button" onClick={() => toggle(id)} aria-pressed={on} className={cn("flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition", on ? "border-[var(--signal)]/50 bg-[var(--signal)]/[0.07]" : "border-white/8 hover:border-white/20")}>
                <span className={cn("flex h-8 w-8 items-center justify-center rounded-lg", on ? "bg-[var(--signal)] text-[var(--ink)]" : "bg-white/6 text-white/60")}>
                  <Icon size={15} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium">{ch.label}</span>
                  <span className="block text-[11px] text-white/40">Best in {ch.formatHint.toLowerCase()}</span>
                </span>
                {modeBadge(ctx.social[id])}
                {on && <Check size={14} className="text-[var(--signal)]" />}
              </button>
            );
          })}
        </div>

        <div className="mt-4">
          <div className="mb-2 text-xs text-white/55">How often?</div>
          <div className="grid grid-cols-2 gap-2">
            {[
              { id: "single" as const, t: "One post", d: "Today at 6 pm" },
              { id: "waves" as const, t: "3-wave push", d: "Launch, reminder, last call" },
            ].map((o) => (
              <button key={o.id} type="button" onClick={() => setPlan(o.id)} aria-pressed={plan === o.id} className={cn("rounded-xl border px-3 py-2 text-left transition", plan === o.id ? "border-[var(--signal)]/50 bg-[var(--signal)]/[0.07]" : "border-white/8 hover:border-white/20")}>
                <div className="text-[13px] font-medium">{o.t}</div>
                <div className="text-[11px] text-white/40">{o.d}</div>
              </button>
            ))}
          </div>
          <ol className="mt-3 space-y-1.5">
            {waves.map((w) => (
              <li key={w.label} className="flex items-center justify-between rounded-lg bg-white/[0.03] px-3 py-1.5 text-[11px]">
                <span className="text-white/70">{w.label}</span>
                <span className="text-white/40">{format(waveDate(now, w), "EEE d MMM, h a")}</span>
              </li>
            ))}
          </ol>
        </div>

        <button
          type="button"
          disabled={pending || total === 0}
          onClick={() =>
            start(async () => {
              const r = await promoteFlyerAction({ flyerId, channels: Array.from(picked) as PromoChannel[], plan });
              setResult(r);
            })
          }
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--signal)] px-4 py-2.5 text-sm font-medium text-[var(--ink)] transition hover:brightness-110 disabled:opacity-50"
        >
          <Sparkles size={15} />
          {pending ? "Drafting…" : total === 0 ? "Pick a channel" : `Draft ${total} post${total > 1 ? "s" : ""} for approval`}
        </button>

        {result && (
          <div className={cn("mt-3 rounded-lg border px-3 py-2.5 text-xs", result.ok ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-100" : "border-red-400/30 bg-red-400/10 text-red-100")}>
            {result.ok ? (
              <>
                {result.created} draft{result.created > 1 ? "s" : ""} waiting in your approval queue, each with this flyer attached.{" "}
                <Link href="/social" className="underline">
                  Review and approve
                </Link>
              </>
            ) : (
              result.error
            )}
          </div>
        )}
        <p className="mt-3 text-[11px] leading-relaxed text-white/35">
          Channels marked <em>Demo link</em> or <em>Not linked</em> still receive drafts. Publishing for real needs a live connection under Settings.
        </p>
      </Section>

      <Section title="Send by WhatsApp" hint="Your customers live here. Opens WhatsApp with the message ready; attach the downloaded image.">
        <div className="flex flex-wrap gap-2">
          <a href={whatsappLink(spec)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/90 px-3 py-2 text-xs font-medium text-emerald-950 hover:bg-emerald-400">
            <MessageCircle size={13} /> Open WhatsApp
          </a>
          <button type="button" onClick={() => copy("whatsapp")} className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/5 px-3 py-2 text-xs hover:bg-white/10">
            {copied === "whatsapp" ? <Check size={13} /> : <Copy size={13} />} {copied === "whatsapp" ? "Copied" : "Copy message"}
          </button>
        </div>
      </Section>

      <Section title="Email it" hint="Send this flyer to leads and customers from your own address.">
        {ctx.email.connected ? (
          <div className="mb-3 flex items-center gap-2 text-xs text-emerald-300">
            <Check size={13} /> Sending as {ctx.email.fromEmail}
          </div>
        ) : (
          <div className="mb-3 rounded-lg border border-[var(--signal)]/25 bg-[var(--signal)]/[0.07] px-3 py-2 text-xs text-white/70">
            Connect your email once (about a minute) and every flyer can be sent from here.
          </div>
        )}
        <Link href={`/email?flyer=${flyerId}${ctx.email.connected ? "" : "&connect=1"}`} className="inline-flex items-center gap-1.5 rounded-lg bg-white/8 px-3 py-2 text-xs font-medium hover:bg-white/12">
          <Mail size={13} /> {ctx.email.connected ? "Compose email" : "Connect email & send"}
        </Link>
      </Section>

      <Section title="Download & print">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              run(async () => {
                const blob = await flyerPngBlob(spec, spec.format === "banner" ? 1.5 : 1);
                downloadBlob(blob, `${fileSlug(ctx.title)}.png`);
              })
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/5 px-3 py-2 text-xs hover:bg-white/10 disabled:opacity-50"
          >
            <Download size={13} /> PNG
          </button>
          <button type="button" onClick={() => downloadBlob(flyerSvgBlob(spec), `${fileSlug(ctx.title)}.svg`)} className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/5 px-3 py-2 text-xs hover:bg-white/10">
            <Download size={13} /> SVG
          </button>
          <button type="button" onClick={() => !printFlyer(spec) && ctx.notify("Allow pop-ups to print")} className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/5 px-3 py-2 text-xs hover:bg-white/10">
            <Printer size={13} /> Print
          </button>
        </div>
        <p className="mt-2 text-[11px] text-white/35">
          {FORMATS[spec.format].w}×{FORMATS[spec.format].h}px. {spec.format !== "a4" && "Choose A4 print in Design for paper."}
        </p>
      </Section>
    </>
  );
}
