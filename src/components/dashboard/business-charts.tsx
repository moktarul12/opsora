"use client";

import { cn } from "@/lib/utils";
import { shortMoney, type DayPoint } from "@/lib/dashboard";

/** Area + line chart of weekly lead inflow. Pure SVG, no chart library. */
export function LeadPulseChart({
  series,
  className,
}: {
  series: DayPoint[];
  className?: string;
}) {
  const W = 560;
  const H = 200;
  const pad = { t: 18, r: 12, b: 28, l: 8 };
  const max = Math.max(1, ...series.map((d) => d.leads));
  const innerW = W - pad.l - pad.r;
  const innerH = H - pad.t - pad.b;
  const step = series.length > 1 ? innerW / (series.length - 1) : innerW;

  const pts = series.map((d, i) => {
    const x = pad.l + i * step;
    const y = pad.t + innerH - (d.leads / max) * innerH;
    return { x, y, ...d };
  });

  const line = pts.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  const area = `${line} L${pts[pts.length - 1]?.x ?? 0},${pad.t + innerH} L${pts[0]?.x ?? 0},${pad.t + innerH} Z`;
  const total = series.reduce((s, d) => s + d.leads, 0);

  return (
    <div className={cn("relative", className)}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={`Lead inflow last ${series.length} days: ${total} total`}>
        <defs>
          <linearGradient id="leadFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#c4a35a" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#c4a35a" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="leadStroke" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#5b8fa8" />
            <stop offset="100%" stopColor="#c4a35a" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75, 1].map((g) => (
          <line
            key={g}
            x1={pad.l}
            x2={W - pad.r}
            y1={pad.t + innerH * (1 - g)}
            y2={pad.t + innerH * (1 - g)}
            stroke="rgba(255,255,255,0.06)"
            strokeDasharray="4 6"
          />
        ))}
        <path d={area} fill="url(#leadFill)" />
        <path d={line} fill="none" stroke="url(#leadStroke)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
        {pts.map((p) => (
          <g key={p.day}>
            <circle cx={p.x} cy={p.y} r={p.leads ? 4.5 : 3} fill={p.leads ? "#c4a35a" : "rgba(255,255,255,0.2)"} stroke="#060d12" strokeWidth="2" />
            <text x={p.x} y={H - 8} textAnchor="middle" fill="rgba(255,255,255,0.4)" fontSize="11" fontFamily="Manrope, sans-serif">
              {p.label}
            </text>
            {p.leads > 0 && (
              <text x={p.x} y={p.y - 10} textAnchor="middle" fill="rgba(255,255,255,0.7)" fontSize="10" fontFamily="Manrope, sans-serif">
                {p.leads}
              </text>
            )}
          </g>
        ))}
      </svg>
      <div className="pointer-events-none absolute right-3 top-2 text-right">
        <div className="text-[10px] uppercase tracking-[0.18em] text-white/40">7-day inflow</div>
        <div className="font-display text-2xl text-[var(--signal)]">{total}</div>
      </div>
    </div>
  );
}

type FunnelStage = { id: string; label: string; value: number; count: number; color: string };

/** Horizontal pipeline funnel — width = money, not count. */
export function PipelineFunnel({ stages, className }: { stages: FunnelStage[]; className?: string }) {
  const max = Math.max(1, ...stages.map((s) => s.value));
  const open = stages.filter((s) => s.id !== "won").reduce((a, s) => a + s.value, 0);
  const won = stages.find((s) => s.id === "won")?.value || 0;

  return (
    <div className={cn("space-y-3", className)}>
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <div className="text-[10px] uppercase tracking-[0.18em] text-white/40">Pipeline shape</div>
          <div className="mt-1 font-display text-xl">{shortMoney(open)} <span className="text-sm text-white/40">open</span></div>
        </div>
        <div className="text-right">
          <div className="text-[10px] uppercase tracking-[0.18em] text-emerald-400/70">Won</div>
          <div className="font-display text-lg text-emerald-300">{shortMoney(won)}</div>
        </div>
      </div>
      <div className="space-y-2.5">
        {stages.map((s) => {
          const pct = Math.max(8, (s.value / max) * 100);
          return (
            <div key={s.id} className="group">
              <div className="mb-1 flex items-baseline justify-between gap-2 text-xs">
                <span className="text-white/65">{s.label}</span>
                <span className="tabular-nums text-white/45">
                  {s.count} · {shortMoney(s.value)}
                </span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-white/[0.05]">
                <div
                  className="h-full rounded-full transition-[width] duration-700 ease-out"
                  style={{ width: `${pct}%`, background: `linear-gradient(90deg, ${s.color}88, ${s.color})` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Ring showing how much of today’s work is cleared. */
export function AttentionRing({
  done,
  total,
  className,
}: {
  done: number;
  total: number;
  className?: string;
}) {
  const r = 42;
  const c = 2 * Math.PI * r;
  const pct = total === 0 ? 1 : Math.min(1, done / total);
  const remaining = Math.max(0, total - done);
  return (
    <div className={cn("flex items-center gap-4", className)}>
      <div className="relative h-[108px] w-[108px] shrink-0">
        <svg viewBox="0 0 108 108" className="-rotate-90">
          <circle cx="54" cy="54" r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="10" />
          <circle
            cx="54"
            cy="54"
            r={r}
            fill="none"
            stroke="#c4a35a"
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={c * (1 - pct)}
            style={{ transition: "stroke-dashoffset .8s ease" }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <div className="font-display text-2xl leading-none">{remaining}</div>
          <div className="text-[10px] uppercase tracking-wider text-white/40">left</div>
        </div>
      </div>
      <div>
        <div className="text-[10px] uppercase tracking-[0.18em] text-white/40">Today’s clearance</div>
        <p className="mt-1 max-w-[14rem] text-sm leading-snug text-white/65">
          {total === 0
            ? "Nothing queued. Ask Opsora for a fresh plan."
            : `${done} of ${total} attention items cleared. Inbox, posts and tasks count here.`}
        </p>
      </div>
    </div>
  );
}
