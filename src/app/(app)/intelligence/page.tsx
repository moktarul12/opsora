import { requireOnboarded } from "@/lib/session";
import { prisma } from "@/lib/db";
import { formatInr } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

export default async function IntelligencePage() {
  const { org } = await requireOnboarded();

  const [opportunities, leads, usage, campaigns, messages] = await Promise.all([
    prisma.opportunity.findMany({ where: { organizationId: org.id } }),
    prisma.lead.groupBy({ by: ["status"], where: { organizationId: org.id }, _count: true }),
    prisma.usageRecord.findMany({
      where: { organizationId: org.id },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
    prisma.campaign.count({ where: { organizationId: org.id } }),
    prisma.message.count({ where: { organizationId: org.id, direction: "inbound" } }),
  ]);

  const won = opportunities.filter((o) => o.stage === "won");
  const open = opportunities.filter((o) => o.stage !== "won" && o.stage !== "lost");
  const pipeline = open.reduce((s, o) => s + o.valueInr, 0);
  const wonValue = won.reduce((s, o) => s + o.valueInr, 0);
  const aiCost = usage.reduce((s, u) => s + u.costInr, 0);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm uppercase tracking-[0.2em] text-[var(--steel)]">Business Intelligence</p>
        <h1 className="mt-1 font-display text-4xl">Revenue · conversion · AI cost</h1>
        <p className="mt-2 text-white/60">
          Connect marketing activity to quotations and closed deals — not vanity post counts.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Open pipeline", value: formatInr(pipeline) },
          { label: "Won value", value: formatInr(wonValue) },
          { label: "Campaigns", value: String(campaigns) },
          { label: "Inbound messages", value: String(messages) },
        ].map((s) => (
          <div key={s.label} className="panel rounded-xl p-4">
            <div className="text-xs uppercase tracking-wider text-[var(--muted)]">{s.label}</div>
            <div className="mt-2 font-display text-2xl">{s.value}</div>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="panel rounded-xl p-5">
          <h2 className="font-display text-xl">Pipeline</h2>
          <ul className="mt-4 space-y-3">
            {opportunities.map((o) => (
              <li key={o.id} className="flex items-center justify-between gap-3 border-b border-white/5 pb-3">
                <div>
                  <div className="text-sm font-medium">{o.title}</div>
                  <div className="mt-1 flex gap-2">
                    <Badge>{o.stage}</Badge>
                    <Badge tone="steel">{o.probability}%</Badge>
                  </div>
                </div>
                <div className="text-[var(--signal)]">{formatInr(o.valueInr)}</div>
              </li>
            ))}
            {opportunities.length === 0 && (
              <li className="text-sm text-white/50">No opportunities yet.</li>
            )}
          </ul>
        </div>

        <div className="panel rounded-xl p-5">
          <h2 className="font-display text-xl">Lead funnel</h2>
          <ul className="mt-4 space-y-2">
            {leads.map((row) => (
              <li key={row.status} className="flex justify-between text-sm">
                <span className="text-white/70">{row.status}</span>
                <span>{row._count}</span>
              </li>
            ))}
          </ul>

          <h2 className="mt-8 font-display text-xl">AI cost ledger</h2>
          <p className="mt-1 text-xs text-white/45">Tracked spend this period: {formatInr(aiCost)}</p>
          <ul className="mt-4 space-y-2">
            {usage.map((u) => (
              <li key={u.id} className="flex justify-between border-b border-white/5 pb-2 text-xs">
                <span className="text-white/65">{u.kind}</span>
                <span>
                  {u.units} units · {formatInr(u.costInr)}
                </span>
              </li>
            ))}
            {usage.length === 0 && <li className="text-sm text-white/50">No usage yet.</li>}
          </ul>
        </div>
      </div>
    </div>
  );
}
