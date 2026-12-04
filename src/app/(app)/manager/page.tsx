import { AskOpsora } from "@/components/dashboard/ask-opsora";
import { requireOnboarded } from "@/lib/session";
import { prisma } from "@/lib/db";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";

export default async function ManagerPage() {
  const { org } = await requireOnboarded();
  const runs = await prisma.agentRun.findMany({
    where: { organizationId: org.id, agentKey: "business_manager" },
    orderBy: { createdAt: "desc" },
    take: 8,
  });

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <p className="text-sm uppercase tracking-[0.2em] text-[var(--steel)]">AI Manager</p>
        <h1 className="mt-1 font-display text-4xl">Talk to Opsora</h1>
        <p className="mt-2 text-white/60">
          Ask for leads, campaigns, follow-ups, or a full daily brief. Drafts only — sends need approval.
        </p>
      </div>
      <AskOpsora defaultPrompt="Find pending leads, prepare follow-up emails, and suggest tomorrow's Instagram post." />
      <div className="panel rounded-xl p-5">
        <h2 className="font-display text-xl">Recent manager runs</h2>
        <ul className="mt-4 space-y-3">
          {runs.map((run) => (
            <li key={run.id} className="border-b border-white/5 pb-3">
              <div className="flex items-center gap-2">
                <Badge tone="steel">{format(run.createdAt, "dd MMM HH:mm")}</Badge>
                <Badge>{run.status}</Badge>
              </div>
              <p className="mt-2 text-sm text-white/70">{run.summary}</p>
            </li>
          ))}
          {runs.length === 0 && <li className="text-sm text-white/50">No runs yet.</li>}
        </ul>
      </div>
    </div>
  );
}
