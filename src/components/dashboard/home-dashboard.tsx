"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  CheckCircle2,
  Inbox,
  Megaphone,
  Radar,
  TrendingUp,
  Globe2,
  Sparkles,
} from "lucide-react";
import { AskOpsora } from "@/components/dashboard/ask-opsora";
import { AttentionRing, LeadPulseChart, PipelineFunnel } from "@/components/dashboard/business-charts";
import { KpiDrawer, type KpiId, type KpiPayload } from "@/components/dashboard/kpi-drawer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { completeTaskAction } from "@/lib/actions/app-actions";
import { connectFacebookDemoAction } from "@/lib/actions/facebook-actions";
import { PIPELINE_STAGES, type DayPoint } from "@/lib/dashboard";
import { cn, formatInr } from "@/lib/utils";

type Task = {
  id: string;
  title: string;
  detail: string | null;
  priority: string;
  agentKey: string | null;
};

type Props = {
  businessName: string;
  tagline: string;
  plan: string;
  llmConnected: boolean;
  facebook: { mode: "disconnected" | "demo" | "live"; oauthReady: boolean };
  linkedinMode: "disconnected" | "demo" | "live";
  kpis: {
    leads: number;
    pipeline: number;
    inbox: number;
    posts: number;
  };
  kpiData: KpiPayload;
  leadSeries: DayPoint[];
  funnel: { id: string; value: number; count: number }[];
  tasks: Task[];
  tasksDoneToday: number;
  attentionTotal: number;
};

export function HomeDashboard(props: Props) {
  const [kpi, setKpi] = useState<KpiId | null>(null);

  const funnelStages = useMemo(
    () =>
      PIPELINE_STAGES.map((s) => {
        const row = props.funnel.find((f) => f.id === s.id) || { value: 0, count: 0 };
        return { ...s, value: row.value, count: row.count };
      }),
    [props.funnel]
  );

  const cards: {
    id: KpiId;
    label: string;
    value: string;
    hint: string;
    icon: React.ComponentType<{ size?: number; className?: string }>;
    tone?: "signal" | "warn";
  }[] = [
    { id: "leads", label: "Total leads", value: String(props.kpis.leads), hint: "Tap for top scores", icon: Radar },
    { id: "pipeline", label: "Pipeline", value: formatInr(props.kpis.pipeline), hint: "Open opportunities", icon: TrendingUp, tone: "signal" },
    { id: "inbox", label: "Inbox needing you", value: String(props.kpis.inbox), hint: "Approve replies", icon: Inbox, tone: props.kpis.inbox > 0 ? "warn" : undefined },
    { id: "posts", label: "Posts to approve", value: String(props.kpis.posts), hint: "Social queue", icon: Megaphone, tone: props.kpis.posts > 0 ? "warn" : undefined },
  ];

  const nextAction =
    props.facebook.mode === "disconnected"
      ? { label: "Connect Facebook in one click", href: "/facebook?connect=1" }
      : props.kpis.posts > 0
        ? { label: `Approve ${props.kpis.posts} social post${props.kpis.posts > 1 ? "s" : ""}`, href: "/social" }
        : props.kpis.inbox > 0
          ? { label: `Clear ${props.kpis.inbox} inbox item${props.kpis.inbox > 1 ? "s" : ""}`, href: "/inbox" }
          : { label: "Open Lead Centre", href: "/leads" };

  return (
    <div className="space-y-6">
      {/* Pulse hero */}
      <section className="relative overflow-hidden rounded-3xl border border-white/[0.07] bg-[radial-gradient(1200px_420px_at_10%_-20%,rgba(196,163,90,0.18),transparent_55%),radial-gradient(900px_360px_at_90%_0%,rgba(91,143,168,0.16),transparent_50%),linear-gradient(180deg,#0d1a22,#060d12)] p-5 sm:p-7">
        <div className="pointer-events-none absolute inset-0 opacity-[0.35]" style={{ backgroundImage: "radial-gradient(rgba(255,255,255,0.05) 1px, transparent 1px)", backgroundSize: "22px 22px" }} />
        <div className="relative flex flex-wrap items-end justify-between gap-5">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] uppercase tracking-[0.28em] text-[var(--steel)]">Business pulse</span>
              <Badge tone="steel">{props.plan}</Badge>
              <Badge tone={props.facebook.mode === "live" ? "success" : props.facebook.mode === "demo" ? "signal" : "default"}>
                FB {props.facebook.mode === "disconnected" ? "off" : props.facebook.mode}
              </Badge>
              <Badge tone={props.linkedinMode === "live" ? "success" : props.linkedinMode === "demo" ? "signal" : "default"}>
                LI {props.linkedinMode === "disconnected" ? "off" : props.linkedinMode}
              </Badge>
            </div>
            <h1 className="mt-3 font-display text-3xl tracking-tight sm:text-4xl lg:text-[2.75rem] lg:leading-[1.08]">
              {props.businessName}
            </h1>
            <p className="mt-2 max-w-xl text-[15px] text-white/60">{props.tagline}</p>
          </div>
          <Link
            href={nextAction.href}
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--signal)] px-5 py-3 text-sm font-medium text-[var(--ink)] shadow-[0_12px_40px_rgba(196,163,90,0.25)] transition hover:brightness-110"
          >
            {nextAction.label}
            <ArrowUpRight size={16} />
          </Link>
        </div>

        {!props.llmConnected && (
          <div className="relative mt-5 rounded-xl border border-[var(--signal)]/25 bg-black/25 px-4 py-3 text-sm text-white/70">
            Demo AI is on.{" "}
            <Link href="/settings" className="text-[var(--signal)] underline">
              Connect your own LLM keys
            </Link>{" "}
            for live generation · press <kbd className="rounded border border-white/20 px-1">⌘K</kbd> anytime.
          </div>
        )}
      </section>

      {/* Clickable KPIs */}
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => setKpi(c.id)}
              className={cn(
                "group rounded-2xl border border-white/[0.07] bg-[linear-gradient(165deg,rgba(18,37,48,0.9),rgba(7,16,22,0.95))] p-4 text-left transition",
                "hover:-translate-y-0.5 hover:border-[var(--signal)]/40 hover:shadow-[0_18px_50px_rgba(0,0,0,0.35)]",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--signal)]/50"
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="text-[11px] uppercase tracking-[0.16em] text-white/40">{c.label}</div>
                <span
                  className={cn(
                    "rounded-lg p-1.5 transition group-hover:bg-[var(--signal)]/15",
                    c.tone === "warn" ? "text-amber-300" : c.tone === "signal" ? "text-[var(--signal)]" : "text-white/45"
                  )}
                >
                  <Icon size={15} />
                </span>
              </div>
              <div className={cn("mt-3 font-display text-3xl tracking-tight", c.tone === "signal" && "text-[var(--signal)]")}>
                {c.value}
              </div>
              <div className="mt-2 flex items-center justify-between text-[11px] text-white/40">
                <span>{c.hint}</span>
                <span className="text-[var(--signal)] opacity-0 transition group-hover:opacity-100">Open →</span>
              </div>
            </button>
          );
        })}
      </section>

      {/* Graphs + attention */}
      <section className="grid gap-4 xl:grid-cols-[1.35fr_0.9fr_0.85fr]">
        <div className="rounded-2xl border border-white/[0.07] bg-[#0a141b] p-5">
          <div className="mb-1 flex items-center justify-between gap-2">
            <h2 className="font-display text-xl">Lead inflow</h2>
            <Link href="/leads" className="text-xs text-[var(--signal)] hover:underline">
              All leads
            </Link>
          </div>
          <p className="mb-3 text-sm text-white/45">New leads discovered or added over the last week.</p>
          <LeadPulseChart series={props.leadSeries} />
        </div>

        <div className="rounded-2xl border border-white/[0.07] bg-[#0a141b] p-5">
          <h2 className="font-display text-xl">Money in motion</h2>
          <p className="mb-4 text-sm text-white/45">Where pipeline value sits by stage.</p>
          <PipelineFunnel stages={funnelStages} />
        </div>

        <div className="rounded-2xl border border-white/[0.07] bg-[#0a141b] p-5">
          <h2 className="font-display text-xl">Attention</h2>
          <p className="mb-4 text-sm text-white/45">Inbox + posts + open tasks.</p>
          <AttentionRing done={props.tasksDoneToday} total={props.attentionTotal} />
          {props.facebook.mode === "disconnected" && (
            <form action={connectFacebookDemoAction} className="mt-5">
              <button
                type="submit"
                className="flex w-full items-center justify-between gap-3 rounded-xl border border-[#1877F2]/40 bg-[#1877F2]/15 px-4 py-3 text-left transition hover:bg-[#1877F2]/25"
              >
                <span>
                  <span className="flex items-center gap-2 text-sm font-medium text-[#8ab4ff]">
                    <Globe2 size={15} /> Connect Facebook
                  </span>
                  <span className="mt-0.5 block text-[11px] text-white/45">One click · demo Pages ready instantly</span>
                </span>
                <ArrowUpRight size={15} className="text-[#8ab4ff]" />
              </button>
            </form>
          )}
        </div>
      </section>

      {/* Ask + priorities */}
      <section className="grid gap-4 xl:grid-cols-[1.25fr_0.85fr]">
        <AskOpsora />

        <div className="rounded-2xl border border-white/[0.07] bg-[#0a141b] p-5">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-xl">Today’s priorities</h2>
              <p className="text-sm text-white/45">Highest revenue leverage first.</p>
            </div>
            <Badge tone="signal">{props.tasks.length} open</Badge>
          </div>
          <ul className="space-y-2.5">
            {props.tasks.length === 0 && (
              <li className="rounded-xl border border-dashed border-white/10 px-4 py-6 text-center text-sm text-white/45">
                All clear — ask Opsora for a fresh plan.
              </li>
            )}
            {props.tasks.map((task) => (
              <li key={task.id} className="flex items-start justify-between gap-3 rounded-xl border border-white/[0.05] bg-black/20 p-3">
                <div className="min-w-0">
                  <div className="text-sm font-medium">{task.title}</div>
                  {task.detail && <div className="mt-1 text-xs text-white/45">{task.detail}</div>}
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <Badge tone={task.priority === "URGENT" || task.priority === "HIGH" ? "danger" : "default"}>{task.priority}</Badge>
                    {task.agentKey && <Badge tone="steel">{task.agentKey}</Badge>}
                  </div>
                </div>
                <form action={completeTaskAction}>
                  <input type="hidden" name="id" value={task.id} />
                  <Button type="submit" size="sm" variant="secondary">
                    <CheckCircle2 size={13} /> Done
                  </Button>
                </form>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Channel runway */}
      <section className="grid gap-3 md:grid-cols-3">
        {[
          {
            href: "/facebook",
            title: "Facebook",
            body: props.facebook.mode === "disconnected" ? "Connect once. AI drafts posts you approve." : "Pages, calendar, comments → leads.",
            accent: "#1877F2",
            cta: props.facebook.mode === "disconnected" ? "Connect now" : "Open studio",
          },
          {
            href: "/studio",
            title: "Flyer Studio",
            body: "Design, preview, promote and email from one place.",
            accent: "#c4a35a",
            cta: "Make a flyer",
          },
          {
            href: "/email",
            title: "Email",
            body: "Send a flyer from your own mailbox with unsubscribe built in.",
            accent: "#5b8fa8",
            cta: "Compose",
          },
        ].map((card) => (
          <Link
            key={card.href}
            href={card.href}
            className="group rounded-2xl border border-white/[0.07] bg-[#0a141b] p-5 transition hover:border-white/20"
            style={{ boxShadow: `inset 0 0 0 1px ${card.accent}22` }}
          >
            <div className="font-display text-xl" style={{ color: card.accent }}>
              {card.title}
            </div>
            <p className="mt-2 text-sm text-white/55">{card.body}</p>
            <div className="mt-4 inline-flex items-center gap-1 text-xs text-white/45 group-hover:text-[var(--signal)]">
              {card.cta} <ArrowUpRight size={12} />
            </div>
          </Link>
        ))}
      </section>

      <KpiDrawer open={!!kpi} onClose={() => setKpi(null)} kpi={kpi} data={props.kpiData} />
    </div>
  );
}

/** Tiny helper used by Facebook page — one-click connect without a modal. */
export function EasyFacebookConnect({ oauthReady }: { oauthReady: boolean }) {
  return (
    <section className="relative overflow-hidden rounded-3xl border border-[#1877F2]/30 bg-[radial-gradient(800px_280px_at_0%_0%,rgba(24,119,242,0.28),transparent_55%),linear-gradient(160deg,#0b1520,#071018)] p-6 sm:p-8">
      <div className="max-w-xl">
        <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] uppercase tracking-[0.18em] text-[#8ab4ff]">
          <Sparkles size={12} /> Connect in one click
        </div>
        <h2 className="mt-4 font-display text-3xl tracking-tight">Connect Facebook</h2>
        <p className="mt-2 text-sm leading-relaxed text-white/60">
          Hit the button. Opsora loads demo Pages instantly so you can plan posts, approve, and turn comments into leads — no Meta App ID needed for the pilot.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <form action={connectFacebookDemoAction}>
            <Button type="submit" size="lg" className="bg-[#1877F2] text-white shadow-[0_12px_40px_rgba(24,119,242,0.35)] hover:brightness-110">
              <Globe2 size={16} /> Connect Facebook
            </Button>
          </form>
          {oauthReady ? (
            <a href="/api/integrations/facebook/start">
              <Button type="button" size="lg" variant="secondary">
                Use real Meta login
              </Button>
            </a>
          ) : (
            <Link href="/settings">
              <Button type="button" size="lg" variant="ghost">
                Add Meta App keys later
              </Button>
            </Link>
          )}
        </div>
        <p className="mt-4 text-[11px] text-white/40">
          Demo mode stays on your machine. Real publishing needs Meta App Review — that path is optional and separate.
        </p>
      </div>
    </section>
  );
}
