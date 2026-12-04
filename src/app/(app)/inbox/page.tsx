import { requireOnboarded } from "@/lib/session";
import { prisma } from "@/lib/db";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { approveReplyAction, draftInboxReplyAction } from "@/lib/actions/app-actions";
import { format } from "date-fns";

export default async function InboxPage() {
  const { org } = await requireOnboarded();
  const messages = await prisma.message.findMany({
    where: { organizationId: org.id },
    orderBy: { createdAt: "desc" },
    include: { customer: true },
    take: 40,
  });

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm uppercase tracking-[0.2em] text-[var(--steel)]">Unified Inbox</p>
        <h1 className="mt-1 font-display text-4xl">Email · WhatsApp · social</h1>
        <p className="mt-2 text-white/60">
          AI classifies intent, drafts replies, and waits for your approval before sending.
        </p>
      </div>

      <div className="space-y-4">
        {messages.map((msg) => (
          <article key={msg.id} className="panel rounded-xl p-5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="steel">{msg.channel}</Badge>
              <Badge
                tone={
                  msg.intent === "COMPLAINT"
                    ? "danger"
                    : msg.intent === "QUOTATION" || msg.intent === "SALES"
                      ? "signal"
                      : msg.intent === "SPAM"
                        ? "default"
                        : "success"
                }
              >
                {msg.intent}
              </Badge>
              <Badge>{msg.status}</Badge>
              <span className="text-xs text-white/40">{format(msg.createdAt, "dd MMM HH:mm")}</span>
            </div>
            <div className="mt-3 text-sm font-medium">{msg.fromLabel}</div>
            {msg.subject && <div className="text-sm text-white/70">{msg.subject}</div>}
            <p className="mt-2 whitespace-pre-wrap text-sm text-white/75">{msg.body}</p>

            {msg.draftReply && (
              <div className="mt-4 rounded-md border border-[var(--signal)]/25 bg-[var(--signal)]/5 p-4">
                <div className="text-xs uppercase tracking-wider text-[var(--signal)]">
                  AI draft reply
                </div>
                <p className="mt-2 whitespace-pre-wrap text-sm text-white/80">{msg.draftReply}</p>
                {msg.direction === "inbound" && msg.status !== "replied" && msg.status !== "sent" && (
                  <form action={approveReplyAction} className="mt-3">
                    <input type="hidden" name="id" value={msg.id} />
                    <Button type="submit" size="sm">
                      Approve & send
                    </Button>
                  </form>
                )}
              </div>
            )}

            {msg.direction === "inbound" && !msg.draftReply && msg.intent !== "SPAM" && (
              <form action={draftInboxReplyAction} className="mt-3">
                <input type="hidden" name="id" value={msg.id} />
                <Button type="submit" size="sm" variant="secondary">
                  Draft AI reply
                </Button>
              </form>
            )}
          </article>
        ))}
        {messages.length === 0 && (
          <div className="panel rounded-xl p-8 text-center text-white/50">
            Inbox empty — load SecureVision demo from onboarding or connect channels in Settings.
          </div>
        )}
      </div>
    </div>
  );
}
