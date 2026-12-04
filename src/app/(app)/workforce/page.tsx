import { requireOnboarded } from "@/lib/session";
import { prisma } from "@/lib/db";
import { AGENTS } from "@/lib/agents";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";

export default async function WorkforcePage() {
  const { org } = await requireOnboarded();
  const [runs, prefs] = await Promise.all([
    prisma.agentRun.findMany({
      where: { organizationId: org.id },
      orderBy: { createdAt: "desc" },
      take: 30,
    }),
    prisma.agentPreference.findMany({ where: { organizationId: org.id } }),
  ]);

  const latestByAgent = new Map<string, (typeof runs)[number]>();
  for (const run of runs) {
    if (!latestByAgent.has(run.agentKey)) latestByAgent.set(run.agentKey, run);
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm uppercase tracking-[0.2em] text-[var(--steel)]">AI Workforce</p>
        <h1 className="mt-1 font-display text-4xl">Your virtual employees</h1>
        <p className="mt-2 text-white/60">
          Ten specialized agents with restricted tools, approval gates, and a shared business memory.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {AGENTS.map((agent) => {
          const latest = latestByAgent.get(agent.key);
          const pref = prefs.find((p) => p.agentKey === agent.key);
          const phase2 = "phase2" in agent && agent.phase2;
          return (
            <div key={agent.key} className="panel rounded-xl p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`h-2.5 w-2.5 rounded-full ${phase2 ? "bg-white/25" : "bg-[var(--signal)] agent-pulse"}`}
                    />
                    <h2 className="font-display text-xl">{agent.name}</h2>
                  </div>
                  <p className="mt-2 text-sm text-white/60">{agent.role}</p>
                </div>
                {phase2 ? <Badge>Phase 2</Badge> : <Badge tone="success">Active</Badge>}
              </div>
              <div className="mt-4 space-y-2 text-xs text-white/50">
                <div>Status: {latest?.status || "IDLE"}</div>
                <div>
                  Model pref: {pref?.provider || org.defaultLlmProvider || "demo"}{" "}
                  {pref?.model ? `· ${pref.model}` : ""}
                </div>
                {latest && (
                  <div className="rounded-md border border-white/8 bg-black/20 p-3 text-white/70">
                    <div className="text-[10px] uppercase tracking-wider text-[var(--muted)]">
                      Last run · {format(latest.createdAt, "dd MMM HH:mm")}
                    </div>
                    <p className="mt-1 line-clamp-3">{latest.summary}</p>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
