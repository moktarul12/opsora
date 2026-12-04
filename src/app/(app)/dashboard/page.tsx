import { format } from "date-fns";
import { requireOnboarded } from "@/lib/session";
import { prisma } from "@/lib/db";
import { HomeDashboard } from "@/components/dashboard/home-dashboard";
import { getIntegrationConfig } from "@/lib/integrations/config";
import { parseConnectionMode } from "@/lib/integrations/types";
import { bucketByDay, lastNDays } from "@/lib/dashboard";
import { planLabel } from "@/lib/plans";

export default async function DashboardPage() {
  const { org } = await requireOnboarded();
  const days = lastNDays(7);
  const weekStart = days[0].start;

  const [
    tasks,
    leadCount,
    messagesNeeding,
    opportunities,
    postsPending,
    llmCount,
    fb,
    li,
    topLeads,
    recentLeads,
    wonThisWeek,
    inboxRows,
    postRows,
    doneToday,
  ] = await Promise.all([
    prisma.task.findMany({
      where: { organizationId: org.id, status: { not: "DONE" } },
      orderBy: [{ sortOrder: "asc" }, { priority: "desc" }],
      take: 8,
    }),
    prisma.lead.count({ where: { organizationId: org.id } }),
    prisma.message.count({
      where: { organizationId: org.id, status: { in: ["unread", "needs_reply"] } },
    }),
    prisma.opportunity.findMany({ where: { organizationId: org.id } }),
    prisma.socialPost.count({
      where: { organizationId: org.id, status: "PENDING_APPROVAL" },
    }),
    prisma.llmCredential.count({ where: { organizationId: org.id } }),
    prisma.integration.findUnique({
      where: { organizationId_provider: { organizationId: org.id, provider: "facebook" } },
    }),
    prisma.integration.findUnique({
      where: { organizationId_provider: { organizationId: org.id, provider: "linkedin" } },
    }),
    prisma.lead.findMany({
      where: { organizationId: org.id },
      orderBy: { score: "desc" },
      take: 12,
    }),
    prisma.lead.findMany({
      where: { organizationId: org.id, createdAt: { gte: weekStart } },
      select: { createdAt: true },
    }),
    prisma.opportunity.findMany({
      where: { organizationId: org.id, stage: "won", updatedAt: { gte: weekStart } },
      select: { createdAt: true, updatedAt: true },
    }),
    prisma.message.findMany({
      where: { organizationId: org.id, status: { in: ["unread", "needs_reply"] } },
      orderBy: { createdAt: "desc" },
      take: 12,
    }),
    prisma.socialPost.findMany({
      where: { organizationId: org.id, status: "PENDING_APPROVAL" },
      orderBy: { createdAt: "desc" },
      take: 12,
    }),
    prisma.task.count({
      where: {
        organizationId: org.id,
        status: "DONE",
        completedAt: { gte: new Date(new Date().setHours(0, 0, 0, 0)) },
      },
    }),
  ]);

  const openOpps = opportunities.filter((o) => o.stage !== "won");
  const pipeline = openOpps.reduce((sum, o) => sum + o.valueInr, 0);

  const leadBuckets = bucketByDay(recentLeads, days);
  const leadSeries = leadBuckets.map((b, i) => ({
    day: b.day,
    label: b.label,
    leads: b.count,
    won: wonThisWeek.filter((w) => {
      const d = days[i];
      return w.updatedAt >= d.start && w.updatedAt < d.end;
    }).length,
  }));

  const funnelMap = new Map<string, { value: number; count: number }>();
  for (const o of opportunities) {
    const cur = funnelMap.get(o.stage) || { value: 0, count: 0 };
    cur.value += o.valueInr;
    cur.count += 1;
    funnelMap.set(o.stage, cur);
  }

  const attentionOpen = tasks.length + messagesNeeding + postsPending;
  const attentionTotal = attentionOpen + doneToday;

  const fbMode = parseConnectionMode(fb?.metadata, fb?.status || "DISCONNECTED");
  const liMode = parseConnectionMode(li?.metadata, li?.status || "DISCONNECTED");
  const fbConfig = getIntegrationConfig("facebook");

  return (
    <HomeDashboard
      businessName={org.businessProfile?.legalName || org.name}
      tagline={
        org.businessProfile?.tagline ||
        "You run the business. Opsora prepares growth work for your approval."
      }
      plan={planLabel(org.plan)}
      llmConnected={llmCount > 0}
      facebook={{ mode: fbMode, oauthReady: fbConfig.oauthReady }}
      linkedinMode={liMode}
      kpis={{
        leads: leadCount,
        pipeline,
        inbox: messagesNeeding,
        posts: postsPending,
      }}
      kpiData={{
        leadTotal: leadCount,
        pipelineTotal: pipeline,
        inboxTotal: messagesNeeding,
        postsTotal: postsPending,
        leads: topLeads.map((l) => ({
          id: l.id,
          companyName: l.companyName,
          contactName: l.contactName,
          score: l.score,
          status: l.status,
          city: l.city,
          source: l.source,
        })),
        opportunities: openOpps
          .slice()
          .sort((a, b) => b.valueInr - a.valueInr)
          .map((o) => ({
            id: o.id,
            title: o.title,
            valueInr: o.valueInr,
            stage: o.stage,
            probability: o.probability,
          })),
        messages: inboxRows.map((m) => ({
          id: m.id,
          channel: m.channel,
          fromName: m.fromLabel,
          subject: m.subject,
          preview: m.body.slice(0, 180),
          status: m.status,
        })),
        posts: postRows.map((p) => ({
          id: p.id,
          platform: p.platform,
          caption: p.caption,
          status: p.status,
          scheduledFor: p.scheduledFor ? format(p.scheduledFor, "dd MMM, HH:mm") : null,
        })),
      }}
      leadSeries={leadSeries}
      funnel={Array.from(funnelMap.entries()).map(([id, v]) => ({ id, ...v }))}
      tasks={tasks.map((t) => ({
        id: t.id,
        title: t.title,
        detail: t.detail,
        priority: t.priority,
        agentKey: t.agentKey,
      }))}
      tasksDoneToday={doneToday}
      attentionTotal={attentionTotal}
    />
  );
}
