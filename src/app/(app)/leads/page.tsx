import { requireOnboarded } from "@/lib/session";
import { prisma } from "@/lib/db";
import { Badge } from "@/components/ui/badge";
import { DiscoverLeadsButton } from "@/components/leads/discover-button";

export default async function LeadsPage() {
  const { org } = await requireOnboarded();
  const leads = await prisma.lead.findMany({
    where: { organizationId: org.id },
    orderBy: [{ score: "desc" }, { createdAt: "desc" }],
    take: 60,
  });

  const byStatus = leads.reduce<Record<string, number>>((acc, lead) => {
    acc[lead.status] = (acc[lead.status] || 0) + 1;
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm uppercase tracking-[0.2em] text-[var(--steel)]">Lead Centre</p>
          <h1 className="mt-1 font-display text-4xl">Discover · qualify · convert</h1>
          <p className="mt-2 text-white/60">
            AI-scored prospects for CCTV installs across Bengaluru apartments, shops, and warehouses.
          </p>
        </div>
        <DiscoverLeadsButton />
      </div>

      <div className="flex flex-wrap gap-2">
        {Object.entries(byStatus).map(([status, count]) => (
          <Badge key={status} tone="default">
            {status}: {count}
          </Badge>
        ))}
      </div>

      <div className="panel overflow-hidden rounded-xl">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-white/8 text-xs uppercase tracking-wider text-[var(--muted)]">
              <tr>
                <th className="px-4 py-3">Company</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">City</th>
                <th className="px-4 py-3">Score</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Fit</th>
              </tr>
            </thead>
            <tbody>
              {leads.map((lead) => (
                <tr key={lead.id} className="border-b border-white/5 hover:bg-white/[0.02]">
                  <td className="px-4 py-3">
                    <div className="font-medium">{lead.companyName}</div>
                    <div className="text-xs text-white/45">{lead.contactName}</div>
                  </td>
                  <td className="px-4 py-3 capitalize text-white/70">{lead.category}</td>
                  <td className="px-4 py-3 text-white/70">{lead.city}</td>
                  <td className="px-4 py-3">
                    <span className="text-[var(--signal)]">{lead.score}</span>
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone={lead.status === "QUOTATION" || lead.status === "WON" ? "success" : "default"}>
                      {lead.status}
                    </Badge>
                  </td>
                  <td className="max-w-xs px-4 py-3 text-xs text-white/55">{lead.fitReason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="panel rounded-xl p-5">
        <h2 className="font-display text-xl">Outreach drafts ready</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {leads
            .filter((l) => l.outreachDraft)
            .slice(0, 4)
            .map((lead) => (
              <div key={lead.id} className="rounded-md border border-white/8 bg-black/20 p-4">
                <div className="text-sm font-medium">{lead.companyName}</div>
                <p className="mt-2 text-xs leading-relaxed text-white/60">{lead.outreachDraft}</p>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}
