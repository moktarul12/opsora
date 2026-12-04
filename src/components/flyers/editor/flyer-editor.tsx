"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Download, Layers, Megaphone, Minus, Plus, Redo2, Type, Undo2, Building2, Check, Loader2, Maximize2, AlertCircle } from "lucide-react";
import { FlyerPreview } from "@/components/flyers/flyer-preview";
import { BusinessPanel, ContentPanel, DesignPanel, PromotePanel, type ConnMode, type PanelCtx } from "@/components/flyers/editor/panels";
import { Inspector, type EditorTab } from "@/components/flyers/editor/inspector";
import { downloadBlob, fileSlug, flyerPngBlob } from "@/components/flyers/editor/export";
import { FORMATS, type FormatId, type FlyerSpec } from "@/lib/flyers/types";
import { saveFlyerAction } from "@/lib/actions/flyer-actions";
import { cn } from "@/lib/utils";

type History = { past: FlyerSpec[]; present: FlyerSpec; future: FlyerSpec[] };

const TABS: { id: EditorTab; label: string; icon: React.ComponentType<{ size?: number }> }[] = [
  { id: "design", label: "Design", icon: Layers },
  { id: "content", label: "Content", icon: Type },
  { id: "business", label: "Business", icon: Building2 },
  { id: "promote", label: "Promote", icon: Megaphone },
];

export function FlyerEditor({
  flyerId,
  initialTitle,
  initialSpec,
  initialTab,
  brandAccent,
  social,
  email,
}: {
  flyerId: string;
  initialTitle: string;
  initialSpec: FlyerSpec;
  initialTab: EditorTab;
  brandAccent: string | null;
  social: Record<"facebook" | "instagram" | "linkedin", ConnMode>;
  email: { connected: boolean; fromEmail?: string };
}) {
  const [hist, setHist] = useState<History>({ past: [], present: initialSpec, future: [] });
  const spec = hist.present;
  const [title, setTitle] = useState(initialTitle);
  const [tab, setTab] = useState<EditorTab>(initialTab);
  const [zoom, setZoom] = useState(1);
  const [toast, setToast] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<"saved" | "dirty" | "saving" | "error">("saved");
  const [exporting, setExporting] = useState(false);

  const lastKey = useRef("");
  const lastTime = useRef(0);

  const update = useCallback((fn: (s: FlyerSpec) => FlyerSpec, key?: string) => {
    const now = Date.now();
    const coalesce = !!key && key === lastKey.current && now - lastTime.current < 1200;
    lastKey.current = key ?? "";
    lastTime.current = now;
    setHist((h) => {
      const next = fn(h.present);
      if (next === h.present) return h;
      if (coalesce) return { ...h, present: next, future: [] };
      return { past: [...h.past.slice(-60), h.present], present: next, future: [] };
    });
  }, []);

  const undo = useCallback(() => {
    lastKey.current = "";
    setHist((h) => (h.past.length ? { past: h.past.slice(0, -1), present: h.past[h.past.length - 1], future: [h.present, ...h.future] } : h));
  }, []);
  const redo = useCallback(() => {
    lastKey.current = "";
    setHist((h) => (h.future.length ? { past: [...h.past, h.present], present: h.future[0], future: h.future.slice(1) } : h));
  }, []);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((t) => (t === msg ? null : t)), 2600);
  }, []);

  /* autosave */
  const latest = useRef({ spec, title });
  latest.current = { spec, title };

  const persist = useCallback(async () => {
    setSaveState("saving");
    try {
      const { spec: s, title: t } = latest.current;
      const clean = { ...s, business: { ...s.business, logoDataUrl: undefined } };
      const r = await saveFlyerAction(flyerId, clean, t);
      setSaveState(r.ok ? "saved" : "error");
    } catch {
      setSaveState("error");
    }
  }, [flyerId]);

  const initial = useRef({ spec: initialSpec, title: initialTitle });
  useEffect(() => {
    // Nothing has changed yet (also covers React StrictMode re-running effects on mount)
    if (spec === initial.current.spec && title === initial.current.title) return;
    setSaveState("dirty");
    const t = window.setTimeout(persist, 900);
    return () => window.clearTimeout(t);
  }, [spec, title, persist]);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (saveState === "dirty" || saveState === "saving") {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [saveState]);

  /* shortcuts */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (!mod) return;
      const target = e.target as HTMLElement | null;
      const typing = target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA");
      if (e.key.toLowerCase() === "s") {
        e.preventDefault();
        persist();
        notify("Saved");
      } else if (e.key.toLowerCase() === "z" && !typing) {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if (e.key.toLowerCase() === "y" && !typing) {
        e.preventDefault();
        redo();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [persist, undo, redo, notify]);

  /* canvas sizing */
  const stageRef = useRef<HTMLDivElement>(null);
  const [stage, setStage] = useState({ w: 640, h: 640 });
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setStage({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    setStage({ w: el.clientWidth, h: el.clientHeight });
    return () => ro.disconnect();
  }, []);

  const box = useMemo(() => ({ w: Math.max(200, (stage.w - 96) * zoom), h: Math.max(200, (stage.h - 150) * zoom) }), [stage, zoom]);

  const ctx: PanelCtx = { spec, update, brandAccent, flyerId, title, social, email, notify };

  const saveLabel =
    saveState === "saving" ? "Saving…" : saveState === "dirty" ? "Unsaved changes" : saveState === "error" ? "Could not save" : "All changes saved";

  return (
    <div className="flex h-screen flex-col bg-[#05090d] text-[var(--fog)]">
      {/* top bar */}
      <header className="flex h-14 shrink-0 items-center gap-3 border-b border-white/[0.07] bg-[#071017] px-3 sm:px-4">
        <Link href="/studio" className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm text-white/60 transition hover:bg-white/8 hover:text-white">
          <ArrowLeft size={15} /> <span className="hidden sm:inline">Studio</span>
        </Link>
        <div className="h-5 w-px bg-white/10" />
        <input
          aria-label="Flyer name"
          value={title}
          maxLength={80}
          onChange={(e) => setTitle(e.target.value)}
          className="min-w-0 max-w-[280px] flex-1 rounded-md bg-transparent px-2 py-1 text-sm font-medium outline-none transition hover:bg-white/5 focus:bg-white/8"
        />
        <span className={cn("hidden items-center gap-1.5 text-[11px] sm:inline-flex", saveState === "error" ? "text-red-300" : "text-white/40")} aria-live="polite">
          {saveState === "saving" ? <Loader2 size={12} className="animate-spin" /> : saveState === "error" ? <AlertCircle size={12} /> : saveState === "saved" ? <Check size={12} className="text-emerald-400" /> : null}
          {saveLabel}
        </span>

        <div className="ml-auto flex items-center gap-1">
          <button type="button" onClick={undo} disabled={!hist.past.length} aria-label="Undo" title="Undo (⌘Z)" className="rounded-lg p-2 text-white/60 transition hover:bg-white/8 hover:text-white disabled:opacity-25">
            <Undo2 size={16} />
          </button>
          <button type="button" onClick={redo} disabled={!hist.future.length} aria-label="Redo" title="Redo (⇧⌘Z)" className="rounded-lg p-2 text-white/60 transition hover:bg-white/8 hover:text-white disabled:opacity-25">
            <Redo2 size={16} />
          </button>
          <div className="mx-1 hidden h-5 w-px bg-white/10 sm:block" />
          <button
            type="button"
            disabled={exporting}
            onClick={async () => {
              setExporting(true);
              try {
                downloadBlob(await flyerPngBlob(spec), `${fileSlug(title)}.png`);
              } catch (e) {
                notify(e instanceof Error ? e.message : "Export failed");
              } finally {
                setExporting(false);
              }
            }}
            className="hidden items-center gap-1.5 rounded-lg border border-white/12 bg-white/5 px-3 py-1.5 text-xs transition hover:bg-white/10 disabled:opacity-50 sm:inline-flex"
          >
            <Download size={13} /> PNG
          </button>
          <button type="button" onClick={() => setTab("promote")} className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--signal)] px-3 py-1.5 text-xs font-medium text-[var(--ink)] transition hover:brightness-110">
            <Megaphone size={13} /> Promote
          </button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* left: tools */}
        <aside className="order-2 flex max-h-[48vh] shrink-0 border-t border-white/[0.07] bg-[#071017] lg:order-1 lg:max-h-none lg:w-[368px] lg:border-r lg:border-t-0">
          <nav className="flex w-[64px] shrink-0 flex-col items-stretch gap-1 border-r border-white/[0.06] py-2" aria-label="Tools">
            {TABS.map((t) => {
              const Icon = t.icon;
              return (
                <button key={t.id} type="button" onClick={() => setTab(t.id)} aria-current={tab === t.id} className={cn("mx-1.5 flex flex-col items-center gap-1 rounded-lg py-2.5 text-[10px] transition", tab === t.id ? "bg-[var(--signal)]/12 text-[var(--signal)]" : "text-white/50 hover:bg-white/5 hover:text-white")}>
                  <Icon size={17} />
                  {t.label}
                </button>
              );
            })}
          </nav>
          <div className="min-w-0 flex-1 overflow-y-auto">
            {tab === "design" && <DesignPanel ctx={ctx} />}
            {tab === "content" && <ContentPanel ctx={ctx} />}
            {tab === "business" && <BusinessPanel ctx={ctx} />}
            {tab === "promote" && <PromotePanel ctx={ctx} />}
          </div>
        </aside>

        {/* centre: canvas */}
        <main className="relative order-1 flex min-h-[52vh] min-w-0 flex-1 flex-col lg:order-2 lg:min-h-0">
          <div
            ref={stageRef}
            className="relative flex min-h-0 flex-1 overflow-auto"
            style={{
              backgroundColor: "#0a1218",
              backgroundImage: "radial-gradient(rgba(255,255,255,0.055) 1px, transparent 1px)",
              backgroundSize: "22px 22px",
            }}
          >
            <div className="m-auto p-8 pb-24">
              <FlyerPreview spec={spec} box={box} className="rounded-sm shadow-[0_30px_90px_rgba(0,0,0,0.65)] ring-1 ring-white/10" />
              <div className="mt-3 text-center text-[11px] text-white/30">
                {FORMATS[spec.format].w} × {FORMATS[spec.format].h} px · {FORMATS[spec.format].label}
              </div>
            </div>
          </div>

          {/* floating toolbar */}
          <div className="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center px-3">
            <div className="pointer-events-auto flex items-center gap-1 rounded-2xl border border-white/10 bg-[#0b1820]/90 p-1.5 shadow-[0_14px_40px_rgba(0,0,0,0.5)] backdrop-blur-xl">
              {(Object.keys(FORMATS) as FormatId[]).map((f) => (
                <button key={f} type="button" onClick={() => update((s) => ({ ...s, format: f }))} aria-pressed={spec.format === f} title={FORMATS[f].hint} className={cn("rounded-lg px-2.5 py-1.5 text-[11px] transition", spec.format === f ? "bg-[var(--signal)] font-medium text-[var(--ink)]" : "text-white/55 hover:bg-white/8 hover:text-white")}>
                  {FORMATS[f].short}
                </button>
              ))}
              <div className="mx-1 h-5 w-px bg-white/10" />
              <button type="button" aria-label="Zoom out" onClick={() => setZoom((z) => Math.max(0.4, +(z - 0.15).toFixed(2)))} className="rounded-lg p-1.5 text-white/60 hover:bg-white/8 hover:text-white">
                <Minus size={14} />
              </button>
              <button type="button" onClick={() => setZoom(1)} className="w-11 rounded-lg py-1.5 text-center text-[11px] text-white/60 hover:bg-white/8" title="Fit to screen">
                {Math.round(zoom * 100)}%
              </button>
              <button type="button" aria-label="Zoom in" onClick={() => setZoom((z) => Math.min(2.5, +(z + 0.15).toFixed(2)))} className="rounded-lg p-1.5 text-white/60 hover:bg-white/8 hover:text-white">
                <Plus size={14} />
              </button>
              <button type="button" aria-label="Fit" onClick={() => setZoom(1)} className="rounded-lg p-1.5 text-white/60 hover:bg-white/8 hover:text-white">
                <Maximize2 size={13} />
              </button>
            </div>
          </div>

          {toast && (
            <div role="status" className="absolute left-1/2 top-4 -translate-x-1/2 rounded-full border border-white/10 bg-[#0b1820]/95 px-4 py-2 text-xs shadow-xl">
              {toast}
            </div>
          )}
        </main>

        {/* right: inspector */}
        <aside className="order-3 hidden w-[320px] shrink-0 border-l border-white/[0.07] bg-[#071017] xl:block">
          <Inspector spec={spec} onFix={setTab} />
        </aside>
      </div>

      {/* inspector below canvas on smaller screens */}
      <div className="order-4 max-h-[40vh] overflow-y-auto border-t border-white/[0.07] bg-[#071017] xl:hidden">
        <Inspector spec={spec} onFix={setTab} />
      </div>
    </div>
  );
}
