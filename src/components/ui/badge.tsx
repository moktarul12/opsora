import { cn } from "@/lib/utils";

export function Badge({
  children,
  tone = "default",
  className,
}: {
  children: React.ReactNode;
  tone?: "default" | "signal" | "steel" | "danger" | "success";
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded px-2 py-0.5 text-[11px] font-medium tracking-wide uppercase",
        tone === "default" && "bg-white/8 text-white/70",
        tone === "signal" && "bg-[var(--signal)]/15 text-[var(--signal)]",
        tone === "steel" && "bg-[var(--steel)]/20 text-[var(--steel)]",
        tone === "danger" && "bg-red-500/15 text-red-300",
        tone === "success" && "bg-emerald-500/15 text-emerald-300",
        className
      )}
    >
      {children}
    </span>
  );
}
