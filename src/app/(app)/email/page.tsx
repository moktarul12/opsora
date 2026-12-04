import { format } from "date-fns";
import { requireOnboarded } from "@/lib/session";
import { prisma } from "@/lib/db";
import { PageHeader } from "@/components/ui/page-header";
import { Badge } from "@/components/ui/badge";
import { EmailConnect } from "@/components/email/email-connect";
import { EmailComposer, type Contact } from "@/components/email/email-composer";
import { loadFlyerSpec } from "@/lib/flyers/image";
import { parseSpec } from "@/lib/flyers/server";
import { removeSuppressionAction } from "@/lib/actions/email-actions";

export default async function EmailPage({ searchParams }: { searchParams: Promise<{ flyer?: string; connect?: string }> }) {
  const { flyer: flyerParam, connect } = await searchParams;
  const { org } = await requireOnboarded();

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const [account, flyers, leads, customers, logs, suppressions, sentToday] = await Promise.all([
    prisma.emailAccount.findUnique({ where: { organizationId: org.id } }),
    prisma.flyer.findMany({ where: { organizationId: org.id }, orderBy: { updatedAt: "desc" }, take: 20 }),
    prisma.lead.findMany({ where: { organizationId: org.id, email: { not: null } }, orderBy: { score: "desc" }, take: 200 }),
    prisma.customer.findMany({ where: { organizationId: org.id, email: { not: null } }, take: 200 }),
    prisma.emailLog.findMany({ where: { organizationId: org.id }, orderBy: { createdAt: "desc" }, take: 12 }),
    prisma.emailSuppression.findMany({ where: { organizationId: org.id }, orderBy: { createdAt: "desc" } }),
    prisma.emailLog.count({ where: { organizationId: org.id, status: "SENT", createdAt: { gte: startOfDay } } }),
  ]);

  const logo = org.businessProfile?.logoUrl?.startsWith("data:image/") ? org.businessProfile.logoUrl : undefined;
  const composerFlyers = flyers.map((f) => {
    const spec = parseSpec(f.specJson);
    spec.business.logoDataUrl = logo;
    return { id: f.id, title: f.title, spec };
  });
  // Honour a ?flyer= link even if it is older than the 20 most recent
  if (flyerParam && !composerFlyers.some((f) => f.id === flyerParam)) {
    const extra = await loadFlyerSpec(org.id, flyerParam);
    if (extra) composerFlyers.unshift({ id: extra.flyer.id, title: extra.flyer.title, spec: extra.spec });
  }

  const suppressed = new Set(suppressions.map((s) => s.email));
  const contacts: Contact[] = [
    ...leads.map((l) => ({ key: `l:${l.id}`, id: l.id, kind: "lead" as const, name: l.contactName || "", company: l.companyName, email: l.email!.toLowerCase(), suppressed: suppressed.has(l.email!.toLowerCase()) })),
    ...customers.map((c) => ({ key: `c:${c.id}`, id: c.id, kind: "customer" as const, name: c.name, company: c.companyName || "", email: c.email!.toLowerCase(), suppressed: suppressed.has(c.email!.toLowerCase()) })),
  ];

  const connected = account?.status === "CONNECTED";

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Email"
        title="Send your flyer to the people who already know you."
        description="A real connection to your own mailbox. Pick a flyer, pick recipients, preview exactly what they will see, and send. Replies land in your inbox."
        badges={<Badge tone={connected ? "success" : "default"}>{connected ? "Connected" : "Not connected"}</Badge>}
      />

      <EmailConnect
        orgName={org.name}
        startOpen={connect === "1"}
        account={
          account
            ? {
                provider: account.provider,
                host: account.host,
                port: account.port,
                secure: account.secure,
                username: account.username,
                fromName: account.fromName,
                fromEmail: account.fromEmail,
                status: account.status,
                lastError: account.lastError,
                verifiedAt: account.verifiedAt?.toISOString() ?? null,
              }
            : null
        }
      />

      <EmailComposer
        connected={connected}
        fromEmail={account?.fromEmail}
        flyers={composerFlyers}
        contacts={contacts}
        initialFlyerId={flyerParam}
        sentToday={sentToday}
      />

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="panel rounded-2xl p-5">
          <h2 className="font-display text-xl">Recent sends</h2>
          {logs.length === 0 ? (
            <p className="mt-3 text-sm text-white/45">Nothing sent yet.</p>
          ) : (
            <ul className="mt-3 divide-y divide-white/5">
              {logs.map((l) => (
                <li key={l.id} className="flex items-start justify-between gap-3 py-2.5 text-sm">
                  <div className="min-w-0">
                    <div className="truncate">{l.toEmail}</div>
                    <div className="truncate text-[11px] text-white/40">{l.status === "FAILED" ? l.error : l.subject}</div>
                  </div>
                  <div className="shrink-0 text-right">
                    <Badge tone={l.status === "SENT" ? "success" : "danger"}>{l.status === "SENT" ? "Sent" : "Failed"}</Badge>
                    <div className="mt-1 text-[10px] text-white/35">{format(l.createdAt, "d MMM, h:mm a")}</div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="panel rounded-2xl p-5">
          <h2 className="font-display text-xl">Opted out</h2>
          <p className="mt-1 text-xs text-white/45">These people clicked unsubscribe. We never email them again unless you add them back.</p>
          {suppressions.length === 0 ? (
            <p className="mt-3 text-sm text-white/45">No one has unsubscribed.</p>
          ) : (
            <ul className="mt-3 divide-y divide-white/5">
              {suppressions.map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <span className="truncate">{s.email}</span>
                  <form action={removeSuppressionAction}>
                    <input type="hidden" name="id" value={s.id} />
                    <button type="submit" className="text-[11px] text-white/40 hover:text-[var(--signal)]">
                      Re-subscribe (only if they asked)
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
