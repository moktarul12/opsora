import { formatInr } from "@/lib/utils";

export type DayPoint = { day: string; label: string; leads: number; won: number };

export const PIPELINE_STAGES = [
  { id: "qualification", label: "Qualify", color: "#5b8fa8" },
  { id: "quotation", label: "Quote", color: "#8fa6b3" },
  { id: "negotiation", label: "Negotiate", color: "#c4a35a" },
  { id: "won", label: "Won", color: "#34d399" },
] as const;

export function stageLabel(stage: string) {
  return PIPELINE_STAGES.find((s) => s.id === stage)?.label || stage;
}

export function lastNDays(n: number, now = new Date()) {
  const days: { key: string; label: string; start: Date; end: Date }[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - i);
    const end = new Date(d);
    end.setDate(end.getDate() + 1);
    days.push({
      key: d.toISOString().slice(0, 10),
      label: d.toLocaleDateString("en-IN", { weekday: "short" }).slice(0, 2),
      start: d,
      end,
    });
  }
  return days;
}

export function bucketByDay<T extends { createdAt: Date }>(
  items: T[],
  days: ReturnType<typeof lastNDays>
) {
  return days.map((d) => ({
    day: d.key,
    label: d.label,
    count: items.filter((x) => x.createdAt >= d.start && x.createdAt < d.end).length,
  }));
}

export function shortMoney(n: number) {
  if (n >= 100000) return `₹${(n / 100000).toFixed(n % 100000 === 0 ? 0 : 1)}L`;
  if (n >= 1000) return `₹${Math.round(n / 1000)}k`;
  return formatInr(n);
}
