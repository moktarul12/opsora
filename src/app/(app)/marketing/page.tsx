import { requireOnboarded } from "@/lib/session";
import { PostFlyerThumb } from "@/components/flyers/post-flyer-thumb";
import { prisma } from "@/lib/db";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { approvePostAction } from "@/lib/actions/app-actions";
import { GenerateCampaignButton } from "@/components/marketing-studio/generate-button";
import { parseJsonArray } from "@/lib/utils";
import { format } from "date-fns";

const OCCASIONS = [
  { when: "Today", idea: "CCTV safety awareness post" },
  { when: "Christmas", idea: "Home security campaign" },
  { when: "New Year", idea: "Annual CCTV maintenance offer" },
  { when: "Summer", idea: "Warehouse security campaign" },
  { when: "School reopen", idea: "School surveillance package" },
];

export default async function MarketingPage() {
  const { org } = await requireOnboarded();
  const [campaigns, posts] = await Promise.all([
    prisma.campaign.findMany({
      where: { organizationId: org.id },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
    prisma.socialPost.findMany({
      where: { organizationId: org.id },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm uppercase tracking-[0.2em] text-[var(--steel)]">Marketing Studio</p>
          <h1 className="mt-1 font-display text-4xl">Campaigns, flyers & posts</h1>
          <p className="mt-2 text-white/60">
            Festival-aware creatives with approval before publish. Visual AI + editable offer text.
          </p>
        </div>
        <GenerateCampaignButton />
      </div>

      <div className="panel rounded-xl p-5">
        <h2 className="font-display text-xl">Occasion radar</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {OCCASIONS.map((o) => (
            <div key={o.when} className="rounded-md border border-white/8 bg-black/20 p-3">
              <div className="text-xs uppercase tracking-wider text-[var(--signal)]">{o.when}</div>
              <div className="mt-2 text-sm text-white/75">{o.idea}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="panel rounded-xl p-5">
          <h2 className="font-display text-xl">Campaigns</h2>
          <ul className="mt-4 space-y-3">
            {campaigns.map((c) => (
              <li key={c.id} className="border-b border-white/5 pb-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-medium">{c.title}</div>
                  <Badge>{c.status}</Badge>
                </div>
                <p className="mt-1 text-xs text-white/55">{c.brief}</p>
                <div className="mt-2 flex flex-wrap gap-1">
                  {parseJsonArray(c.platforms).map((p) => (
                    <Badge key={p} tone="steel">
                      {p}
                    </Badge>
                  ))}
                </div>
              </li>
            ))}
            {campaigns.length === 0 && (
              <li className="text-sm text-white/50">No campaigns yet — generate one.</li>
            )}
          </ul>
        </div>

        <div className="panel rounded-xl p-5">
          <h2 className="font-display text-xl">Approval queue</h2>
          <ul className="mt-4 space-y-4">
            {posts.map((post) => (
              <li key={post.id} className="rounded-md border border-white/8 bg-black/20 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="signal">{post.platform}</Badge>
                  <Badge>{post.status}</Badge>
                  {post.scheduledFor && (
                    <span className="text-xs text-white/45">
                      {format(post.scheduledFor, "dd MMM, HH:mm")}
                    </span>
                  )}
                </div>
                {post.flyerId && (
                  <div className="mt-3">
                    <PostFlyerThumb orgId={org.id} flyerId={post.flyerId} size={110} />
                  </div>
                )}
                <p className="mt-3 text-sm leading-relaxed text-white/80">{post.caption}</p>
                {post.visualBrief && (
                  <p className="mt-2 text-xs text-[var(--steel)]">Visual: {post.visualBrief}</p>
                )}
                {post.status === "PENDING_APPROVAL" && (
                  <form action={approvePostAction} className="mt-3">
                    <input type="hidden" name="id" value={post.id} />
                    <Button type="submit" size="sm" className="approve-flash">
                      Approve & publish
                    </Button>
                  </form>
                )}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
