"use client";

import { cn } from "@/lib/utils";

export const inputCls =
  "w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-[var(--fog)] outline-none transition placeholder:text-white/30 focus:border-[var(--signal)]/50";

export function Section({
  title,
  hint,
  children,
  action,
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <section className="border-b border-white/[0.06] px-4 py-4 last:border-b-0">
      <div className="mb-3 flex items-start justify-between gap-2">
        <div>
          <h3 className="text-[11px] font-medium uppercase tracking-[0.18em] text-white/50">{title}</h3>
          {hint && <p className="mt-1 text-[11px] leading-snug text-white/35">{hint}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function Field({
  label,
  children,
  right,
}: {
  label: string;
  children: React.ReactNode;
  right?: React.ReactNode;
}) {
  return (
    <label className="mb-3 block last:mb-0">
      <span className="mb-1 flex items-center justify-between text-xs text-white/55">
        {label}
        {right}
      </span>
      {children}
    </label>
  );
}

export function Switch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      title={checked ? `Hide ${label}` : `Show ${label}`}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative h-4 w-7 shrink-0 rounded-full border transition",
        checked ? "border-[var(--signal)]/60 bg-[var(--signal)]/40" : "border-white/15 bg-white/5"
      )}
    >
      <span
        className={cn(
          "absolute top-1/2 h-3 w-3 -translate-y-1/2 rounded-full bg-white transition-all",
          checked ? "left-[13px]" : "left-[2px] opacity-60"
        )}
      />
    </button>
  );
}

export function Chip({
  active,
  children,
  onClick,
  title,
}: {
  active?: boolean;
  children: React.ReactNode;
  onClick: () => void;
  title?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-pressed={active}
      className={cn(
        "rounded-lg border px-2.5 py-1.5 text-xs transition",
        active
          ? "border-[var(--signal)]/60 bg-[var(--signal)]/12 text-[var(--signal)]"
          : "border-white/10 bg-white/[0.03] text-white/60 hover:border-white/25 hover:text-white"
      )}
    >
      {children}
    </button>
  );
}
