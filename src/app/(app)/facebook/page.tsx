import Link from "next/link";
import { PostFlyerThumb } from "@/components/flyers/post-flyer-thumb";
import { format } from "date-fns";
import { requireOnboarded } from "@/lib/session";
import { prisma } from "@/lib/db";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { parseJsonArray } from "@/lib/utils";
import { getIntegrationConfig } from "@/lib/integrations/config";
import { parseConnectionMode } from "@/lib/integrations/types";
import {
  ConnectionActions,
  ConnectionTruthBanner,
} from "@/components/integrations/connection-truth";
import { PageHeader } from "@/components/ui/page-header";
import {
  connectFacebookDemoAction,
  disconnectFacebookAction,
  selectFacebookPagesAction,
  createFacebookPostDraftAction,
  approveFacebookPostAction,
  rejectFacebookPostAction,
  updateFacebookPostAction,
  generateFacebookPageSetupAction,
  saveFacebookPageSetupAction,
  markRelatedPageFollowedAction,
  approveRelatedOutreachAction,
  seedFacebookCommentLeadsAction,
  approveCommentReplyAction,
} from "@/lib/actions/facebook-actions";
import { FillCalendarButton } from "@/components/facebook/action-buttons";
import { EasyFacebookConnect } from "@/components/dashboard/home-dashboard";

export default async function FacebookPage({
  searchParams,
}: {
  searchParams: Promise<{ step?: string }>;
}) {
  const { step } = await searchParams;
  const { org } = await requireOnboarded();

  const [integration, pages, setup, posts, related, comments, audits] = await Promise.all([
    prisma.integration.findUnique({
      where: { organizationId_provider: { organizationId: org.id, provider: "facebook" } },
    }),
    prisma.facebookPage.findMany({ where: { organizationId: org.id }, orderBy: { name: "asc" } }),
    prisma.facebookPageSetup.findUnique({ where: { organizationId: org.id } }),
    prisma.socialPost.findMany({
      where: { organizationId: org.id, platform: "facebook" },
      orderBy: [{ scheduledFor: "asc" }, { createdAt: "desc" }],
      take: 40,
    }),
    prisma.relatedPageSuggestion.findMany({
      where: { organizationId: org.id },
      orderBy: { createdAt: "asc" },
    }),
    prisma.facebookComment.findMany({
      where: { organizationId: org.id },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
    prisma.auditLog.findMany({
      where: { organizationId: org.id, action: { startsWith: "facebook." } },
      orderBy: { createdAt: "desc" },
      take: 12,
    }),
  ]);

  const connected = integration?.status === "CONNECTED";
  const mode = parseConnectionMode(integration?.metadata, integration?.status || "DISCONNECTED");
  const fbConfig = getIntegrationConfig("facebook");
  const selectedPages = pages.filter((p) => p.isSelected);
  const checklist = (() => {
    try {
      return JSON.parse(setup?.checklist || "[]") as { item: string; auto?: boolean; done?: boolean }[];
    } catch {
      return [];
    }
  })();

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Facebook"
        title="Page studio"
        description="Opsora plans, writes and schedules posts — you approve. AI prepares content; it does not magically grow followers."
        badges={
          <>
            <Badge tone={mode === "live" ? "success" : mode === "demo" ? "signal" : "default"}>
              {mode === "live" ? "Live OAuth" : mode === "demo" ? "Demo only" : "Not connected"}
            </Badge>
            {setup?.pausePosting && <Badge tone="danger">Posting paused</Badge>}
            {setup?.autoPublish && <Badge tone="signal">Auto-publish on</Badge>}
            <Badge tone="steel">{selectedPages.length} page(s)</Badge>
            {step === "pages" && <Badge tone="signal">Pick your Pages</Badge>}
          </>
        }
      />

      <ConnectionTruthBanner
        mode={mode}
        config={fbConfig}
        liveHref="/api/integrations/facebook/start"
      />

      {!connected ? (
        <EasyFacebookConnect oauthReady={fbConfig.oauthReady} />
      ) : (
        <>
          <section className="panel rounded-xl p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl">Pages you manage</h2>
                <p className="mt-1 text-sm text-white/55">
                  {mode === "demo"
                    ? "These are simulated Pages for product exploration — not from Meta."
                    : "Select one or more Pages. One post can publish to all selected brands."}
                </p>
              </div>
              <ConnectionActions
                mode={mode}
                config={fbConfig}
                demoAction={connectFacebookDemoAction}
                disconnectAction={disconnectFacebookAction}
                liveStartPath="/api/integrations/facebook/start"
              />
            </div>
            <form action={selectFacebookPagesAction} className="mt-5 space-y-3">
              {pages.map((page) => (
                <label
                  key={page.id}
                  className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-white/8 bg-black/20 px-4 py-3"
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      name="pageId"
                      value={page.pageId}
                      defaultChecked={page.isSelected}
                    />
                    <div>
                      <div className="font-medium">{page.name}</div>
                      <div className="text-xs text-white/45">
                        {page.category} · {page.followers.toLocaleString()} followers
                      </div>
                    </div>
                  </div>
                  <Badge tone="steel">{page.accessHint?.split(",")[0]}</Badge>
                </label>
              ))}
              <Button type="submit">Save Page selection</Button>
            </form>
          </section>

          <section className="grid gap-6 lg:grid-cols-2">
            <div className="panel rounded-xl p-6">
              <h2 className="font-display text-2xl">2. Draft & approve posts</h2>
              <p className="mt-1 text-xs text-white/45">
                {mode === "demo"
                  ? "Approve & publish writes to Opsora only (simulated). No Graph API call."
                  : "Approve & publish will call Meta Graph when live tokens + Page tokens are present."}
              </p>
              <form action={createFacebookPostDraftAction} className="mt-4 space-y-3">
                <Textarea
                  name="prompt"
                  placeholder="e.g. New Year AMC offer for previous customers + free inspection for apartments"
                />
                <Button type="submit" disabled={!selectedPages.length}>
                  AI draft for selected Pages
                </Button>
              </form>
              <div className="mt-4">
                <FillCalendarButton disabled={!selectedPages.length} />
              </div>
            </div>

            <div className="panel rounded-xl p-6">
              <h2 className="font-display text-2xl">Safeguards</h2>
              <ul className="mt-3 space-y-2 text-sm text-white/65">
                <li>· Owner approval required until you enable auto-publish</li>
                <li>· Nothing posts without a connected Page selection</li>
                <li>· Emergency pause lives in Page Setup below</li>
                <li>· Every AI action is audited</li>
              </ul>
              <Link href="/social" className="mt-4 inline-block text-sm text-[var(--signal)]">
                Open Social HQ →
              </Link>
            </div>
          </section>

          <section className="panel rounded-xl p-6">
            <h2 className="font-display text-2xl">Approval queue & 30-day calendar</h2>
            <div className="mt-4 space-y-4">
              {posts.map((post) => (
                <article key={post.id} className="rounded-xl border border-white/8 bg-black/25 p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge>{post.status}</Badge>
                    {post.scheduledFor && (
                      <Badge tone="steel">{format(post.scheduledFor, "dd MMM yyyy HH:mm")}</Badge>
                    )}
                    {post.status === "PUBLISHED" && (
                      <>
                        <Badge tone="success">{post.likesCount} likes</Badge>
                        <Badge tone="success">{post.commentsCount} comments</Badge>
                        <Badge tone="signal">{post.enquiriesCount} enquiries</Badge>
                      </>
                    )}
                  </div>
                  {post.flyerId && (
                    <div className="mt-3">
                      <PostFlyerThumb orgId={org.id} flyerId={post.flyerId} size={120} />
                    </div>
                  )}
                  <form action={updateFacebookPostAction} className="mt-3 space-y-2">
                    <input type="hidden" name="id" value={post.id} />
                    <Textarea name="caption" defaultValue={post.caption} rows={5} />
                    <div className="flex flex-wrap gap-2">
                      {parseJsonArray(post.hashtags).map((t) => (
                        <Badge key={t} tone="signal">
                          {t}
                        </Badge>
                      ))}
                    </div>
                    <Input
                      name="scheduledFor"
                      type="datetime-local"
                      defaultValue={
                        post.scheduledFor
                          ? format(post.scheduledFor, "yyyy-MM-dd'T'HH:mm")
                          : undefined
                      }
                    />
                    {(post.status === "PENDING_APPROVAL" || post.status === "DRAFT" || post.status === "SCHEDULED") && (
                      <div className="flex flex-wrap gap-2">
                        <Button type="submit" size="sm" variant="secondary">
                          Save edits
                        </Button>
                        <Button formAction={approveFacebookPostAction} name="mode" value="now" size="sm">
                          Approve & publish now
                        </Button>
                        <Button
                          formAction={approveFacebookPostAction}
                          name="mode"
                          value="schedule"
                          size="sm"
                          variant="secondary"
                        >
                          Approve & schedule
                        </Button>
                        <Button formAction={rejectFacebookPostAction} size="sm" variant="ghost">
                          Reject
                        </Button>
                      </div>
                    )}
                  </form>
                  {post.visualBrief && (
                    <p className="mt-2 text-xs text-[var(--steel)]">Visual: {post.visualBrief}</p>
                  )}
                </article>
              ))}
              {posts.length === 0 && (
                <p className="text-sm text-white/50">No Facebook posts yet — draft one or fill the calendar.</p>
              )}
            </div>
          </section>

          <section className="panel rounded-xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-2xl">5. Page Setup wizard</h2>
              <form action={generateFacebookPageSetupAction}>
                <Button type="submit" variant="secondary" size="sm">
                  AI generate setup
                </Button>
              </form>
            </div>
            <form action={saveFacebookPageSetupAction} className="mt-4 grid gap-3 md:grid-cols-2">
              <div className="md:col-span-2">
                <label className="mb-1 block text-xs text-white/50">About</label>
                <Textarea name="aboutText" defaultValue={setup?.aboutText || ""} rows={4} />
              </div>
              <div>
                <label className="mb-1 block text-xs text-white/50">Services</label>
                <Textarea name="servicesText" defaultValue={setup?.servicesText || ""} />
              </div>
              <div>
                <label className="mb-1 block text-xs text-white/50">Business hours</label>
                <Input name="businessHours" defaultValue={setup?.businessHours || ""} />
              </div>
              <div>
                <label className="mb-1 block text-xs text-white/50">Contact</label>
                <Input name="contactDetails" defaultValue={setup?.contactDetails || ""} />
              </div>
              <div>
                <label className="mb-1 block text-xs text-white/50">CTA suggestion</label>
                <Input name="ctaSuggestion" defaultValue={setup?.ctaSuggestion || "Get quote"} />
              </div>
              <div className="md:col-span-2">
                <label className="mb-1 block text-xs text-white/50">Profile picture brief</label>
                <Input name="profileBrief" defaultValue={setup?.profileBrief || ""} />
              </div>
              <div className="md:col-span-2">
                <label className="mb-1 block text-xs text-white/50">Cover image brief</label>
                <Input name="coverBrief" defaultValue={setup?.coverBrief || ""} />
              </div>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="autoPublish" defaultChecked={setup?.autoPublish} />
                Allow auto-publish after approval rules
              </label>
              <label className="flex items-center gap-2 text-sm text-red-200">
                <input type="checkbox" name="pausePosting" defaultChecked={setup?.pausePosting} />
                Pause all Facebook posting
              </label>
              <div className="md:col-span-2">
                <Button type="submit">Save Page Setup</Button>
              </div>
            </form>
            {checklist.length > 0 && (
              <ul className="mt-4 space-y-2">
                {checklist.map((c) => (
                  <li key={c.item} className="flex items-center justify-between text-sm text-white/70">
                    <span>{c.item}</span>
                    <Badge tone={c.auto ? "steel" : "default"}>{c.auto ? "Auto draft" : "Manual"}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="grid gap-6 lg:grid-cols-2">
            <div className="panel rounded-xl p-6">
              <h2 className="font-display text-2xl">Related pages</h2>
              <p className="mt-2 text-sm text-white/55">
                Suggest, don&apos;t automate follows. Owner follows manually. Outreach needs approval.
              </p>
              <ul className="mt-4 space-y-3">
                {related.map((r) => (
                  <li key={r.id} className="rounded-lg border border-white/8 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-medium">{r.name}</div>
                      <Badge>{r.status}</Badge>
                    </div>
                    <p className="mt-1 text-xs text-white/50">{r.reason}</p>
                    {r.outreachDraft && (
                      <p className="mt-2 text-xs text-white/65">{r.outreachDraft}</p>
                    )}
                    <div className="mt-3 flex gap-2">
                      <form action={markRelatedPageFollowedAction}>
                        <input type="hidden" name="id" value={r.id} />
                        <Button type="submit" size="sm" variant="secondary">
                          Mark followed
                        </Button>
                      </form>
                      <form action={approveRelatedOutreachAction}>
                        <input type="hidden" name="id" value={r.id} />
                        <Button type="submit" size="sm">
                          Approve outreach draft
                        </Button>
                      </form>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            <div className="panel rounded-xl p-6">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display text-2xl">Comments → leads</h2>
                <form action={seedFacebookCommentLeadsAction}>
                  <Button type="submit" size="sm" variant="secondary">
                    Sync demo comments
                  </Button>
                </form>
              </div>
              <ul className="mt-4 space-y-3">
                {comments.map((c) => (
                  <li key={c.id} className="rounded-lg border border-white/8 p-3">
                    <div className="flex gap-2">
                      <Badge tone={c.isEnquiry ? "signal" : "default"}>
                        {c.isEnquiry ? "Enquiry" : "Comment"}
                      </Badge>
                      <Badge>{c.status}</Badge>
                    </div>
                    <div className="mt-2 text-sm font-medium">{c.authorName}</div>
                    <p className="text-sm text-white/70">{c.body}</p>
                    {c.replyDraft && (
                      <p className="mt-2 text-xs text-[var(--signal)]">Draft: {c.replyDraft}</p>
                    )}
                    {c.status === "needs_reply" && (
                      <form action={approveCommentReplyAction} className="mt-2">
                        <input type="hidden" name="id" value={c.id} />
                        <Button type="submit" size="sm">
                          Approve reply
                        </Button>
                      </form>
                    )}
                  </li>
                ))}
                {comments.length === 0 && (
                  <li className="text-sm text-white/50">Publish a post, then sync comments.</li>
                )}
              </ul>
            </div>
          </section>

          <section className="panel rounded-xl p-6">
            <h2 className="font-display text-xl">Action log</h2>
            <ul className="mt-3 space-y-2 text-xs text-white/55">
              {audits.map((a) => (
                <li key={a.id}>
                  {format(a.createdAt, "dd MMM HH:mm")} · {a.action} · {a.detail}
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </div>
  );
}
