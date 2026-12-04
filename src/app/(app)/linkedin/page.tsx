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
import { LINKEDIN_NETWORK_SUGGESTIONS } from "@/lib/linkedin/demo";
import { getIntegrationConfig } from "@/lib/integrations/config";
import { parseConnectionMode } from "@/lib/integrations/types";
import {
  ConnectionActions,
  ConnectionTruthBanner,
} from "@/components/integrations/connection-truth";
import { ConnectModalTrigger } from "@/components/integrations/connect-modal";
import { PageHeader } from "@/components/ui/page-header";
import {
  connectLinkedInDemoAction,
  disconnectLinkedInAction,
  selectLinkedInPagesAction,
  draftLinkedInCreativeAction,
  approveLinkedInPostAction,
  rejectLinkedInPostAction,
  generateLinkedInSetupAction,
  saveLinkedInSetupAction,
  crossPostToLinkedInAction,
} from "@/lib/actions/linkedin-actions";
import { LinkedInCreativeButtons } from "@/components/linkedin/creative-buttons";

export default async function LinkedInPage({
  searchParams,
}: {
  searchParams: Promise<{ step?: string }>;
}) {
  const { step } = await searchParams;
  const { org } = await requireOnboarded();

  const [integration, pages, setup, posts, assets, fbPublished, audits] = await Promise.all([
    prisma.integration.findUnique({
      where: { organizationId_provider: { organizationId: org.id, provider: "linkedin" } },
    }),
    prisma.linkedInOrganization.findMany({
      where: { organizationId: org.id },
      orderBy: { name: "asc" },
    }),
    prisma.linkedInProfileSetup.findUnique({ where: { organizationId: org.id } }),
    prisma.socialPost.findMany({
      where: { organizationId: org.id, platform: "linkedin" },
      orderBy: [{ scheduledFor: "asc" }, { createdAt: "desc" }],
      take: 36,
    }),
    prisma.linkedInCreativeAsset.findMany({
      where: { organizationId: org.id },
      orderBy: { createdAt: "desc" },
      take: 8,
    }),
    prisma.socialPost.findMany({
      where: { organizationId: org.id, platform: "facebook", status: "PUBLISHED" },
      orderBy: { publishedAt: "desc" },
      take: 5,
    }),
    prisma.auditLog.findMany({
      where: { organizationId: org.id, action: { startsWith: "linkedin." } },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
  ]);

  const connected = integration?.status === "CONNECTED";
  const mode = parseConnectionMode(integration?.metadata, integration?.status || "DISCONNECTED");
  const liConfig = getIntegrationConfig("linkedin");
  const selected = pages.filter((p) => p.isSelected);

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="LinkedIn · B2B growth lane"
        title="Thought leadership that books site inspections."
        description="Carousels, ROI checklists, facility-manager hooks — drafted by Opsora, approved by you. Not vanity impressions. Pipeline conversations."
        badges={
          <>
            <Badge tone={mode === "live" ? "success" : mode === "demo" ? "signal" : "default"}>
              {mode === "live" ? "Live OAuth" : mode === "demo" ? "Demo only" : "Not connected"}
            </Badge>
            <Badge tone="steel">{selected.length} page(s)</Badge>
            {setup?.pausePosting && <Badge tone="danger">Paused</Badge>}
            {step === "pages" && <Badge tone="signal">Select company pages</Badge>}
          </>
        }
      />

      <ConnectionTruthBanner
        mode={mode}
        config={liConfig}
        liveHref="/api/integrations/linkedin/start"
      />

      {!connected ? (
        <section className="panel rounded-xl p-6">
          <h2 className="font-display text-2xl">Connect LinkedIn</h2>
          <p className="mt-2 text-sm text-white/60">
            Demo explores the UX with fake company pages. Live OAuth needs LinkedIn partner API
            products + <code className="text-white/80">LINKEDIN_CLIENT_*</code> env vars.
          </p>
          <div className="mt-5">
            <ConnectModalTrigger
              config={liConfig}
              demoAction={connectLinkedInDemoAction}
              liveStartPath="/api/integrations/linkedin/start"
              label="Connect LinkedIn"
            />
          </div>
        </section>
      ) : (
        <>
          <section className="panel rounded-xl p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl">Company pages</h2>
                <p className="mt-1 text-sm text-white/55">
                  {mode === "demo"
                    ? "Simulated organizations for product testing — not from LinkedIn."
                    : "Multi-brand ready — one creative can publish to every selected organization."}
                </p>
              </div>
              <ConnectionActions
                mode={mode}
                config={liConfig}
                demoAction={connectLinkedInDemoAction}
                disconnectAction={disconnectLinkedInAction}
                liveStartPath="/api/integrations/linkedin/start"
              />
            </div>
            <form action={selectLinkedInPagesAction} className="mt-5 space-y-3">
              {pages.map((page) => (
                <label
                  key={page.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/8 bg-gradient-to-r from-[#0A66C2]/10 to-transparent px-4 py-3"
                >
                  <div className="flex items-center gap-3">
                    <input type="checkbox" name="urn" value={page.urn} defaultChecked={page.isSelected} />
                    <div>
                      <div className="font-medium">{page.name}</div>
                      <div className="text-xs text-white/45">
                        {page.industry} · {page.followers.toLocaleString()} followers · {page.role}
                      </div>
                    </div>
                  </div>
                  <Badge tone="steel">Admin</Badge>
                </label>
              ))}
              <Button type="submit">Save company pages</Button>
            </form>
          </section>

          <section className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
            <div className="panel relative overflow-hidden rounded-xl p-6">
              <div className="pointer-events-none absolute -right-8 top-0 h-32 w-32 rounded-full bg-[var(--signal)]/10 blur-2xl" />
              <h2 className="font-display text-2xl">Creative forge</h2>
              <p className="mt-2 text-sm text-white/55">
                Pick a format. Opsora writes the hook, body, and carousel spine in your brand voice.
              </p>
              <form action={draftLinkedInCreativeAction} className="mt-5 space-y-3">
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {[
                    ["carousel", "Document carousel"],
                    ["thought_leadership", "Thought leadership"],
                    ["case_snippet", "Case snippet"],
                    ["offer", "Offer / CTA"],
                    ["poll", "Poll prompt"],
                    ["employee_advocacy", "Owner voice"],
                  ].map(([value, label]) => (
                    <label
                      key={value}
                      className="flex cursor-pointer items-center gap-2 rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm"
                    >
                      <input type="radio" name="format" value={value} defaultChecked={value === "carousel"} />
                      {label}
                    </label>
                  ))}
                </div>
                <Input
                  name="topic"
                  placeholder="e.g. 6 camera placements every warehouse forgets"
                />
                <Button type="submit" disabled={!selected.length}>
                  Forge LinkedIn creative
                </Button>
              </form>
              <div className="mt-4">
                <LinkedInCreativeButtons disabled={!selected.length} />
              </div>
            </div>

            <div className="space-y-4">
              <div className="panel rounded-xl p-5">
                <h3 className="font-display text-xl">Asset library</h3>
                <ul className="mt-3 space-y-3">
                  {assets.map((a) => {
                    const slides = parseJsonArray(a.slidesJson);
                    return (
                      <li key={a.id} className="rounded-lg border border-white/8 p-3">
                        <div className="flex items-center gap-2">
                          <Badge tone="signal">{a.kind}</Badge>
                          <span className="text-sm font-medium">{a.title}</span>
                        </div>
                        {a.hook && <p className="mt-2 text-xs text-white/60">{a.hook}</p>}
                        {slides.length > 0 && (
                          <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
                            {JSON.parse(a.slidesJson).map((s: { n: number; title: string }) => (
                              <div
                                key={s.n}
                                className="min-w-[120px] rounded-md border border-white/10 bg-[var(--ink)] p-2"
                              >
                                <div className="text-[10px] text-[var(--signal)]">Slide {s.n}</div>
                                <div className="mt-1 text-xs text-white/80">{s.title}</div>
                              </div>
                            ))}
                          </div>
                        )}
                      </li>
                    );
                  })}
                  {assets.length === 0 && (
                    <li className="text-sm text-white/50">Forge a carousel to fill the library.</li>
                  )}
                </ul>
              </div>

              <div className="panel rounded-xl p-5">
                <h3 className="font-display text-xl">Adapt from Facebook wins</h3>
                <ul className="mt-3 space-y-2">
                  {fbPublished.map((p) => (
                    <li key={p.id} className="rounded-lg border border-white/8 p-3">
                      <p className="line-clamp-2 text-xs text-white/65">{p.caption}</p>
                      <form action={crossPostToLinkedInAction} className="mt-2">
                        <input type="hidden" name="sourceId" value={p.id} />
                        <Button type="submit" size="sm" variant="secondary" disabled={!selected.length}>
                          Rewrite for LinkedIn
                        </Button>
                      </form>
                    </li>
                  ))}
                  {fbPublished.length === 0 && (
                    <li className="text-sm text-white/50">
                      Publish on <Link className="text-[var(--signal)]" href="/facebook">Facebook</Link> first.
                    </li>
                  )}
                </ul>
              </div>
            </div>
          </section>

          <section className="panel rounded-xl p-6">
            <h2 className="font-display text-2xl">Approval runway</h2>
            <div className="mt-4 space-y-4">
              {posts.map((post) => {
                let slides: { n: number; title: string; body?: string }[] = [];
                try {
                  slides = JSON.parse(post.carouselJson || "[]");
                } catch {
                  slides = [];
                }
                return (
                  <article
                    key={post.id}
                    className="overflow-hidden rounded-xl border border-white/8 bg-gradient-to-br from-black/40 to-[#0A66C2]/5"
                  >
                    <div className="border-b border-white/5 px-4 py-3 flex flex-wrap gap-2">
                      <Badge>{post.status}</Badge>
                      <Badge tone="signal">{post.format}</Badge>
                      {post.scheduledFor && (
                        <Badge tone="steel">{format(post.scheduledFor, "dd MMM yyyy")}</Badge>
                      )}
                      {post.status === "PUBLISHED" && (
                        <>
                          <Badge tone="success">{post.likesCount} reactions</Badge>
                          <Badge tone="success">{post.commentsCount} comments</Badge>
                          <Badge tone="signal">{post.enquiriesCount} enquiries</Badge>
                        </>
                      )}
                    </div>
                    <div className="grid gap-4 p-4 lg:grid-cols-[1.2fr_0.8fr]">
                      <div>
                        {post.articleTitle && (
                          <h3 className="font-display text-xl text-white">{post.articleTitle}</h3>
                        )}
                        {post.flyerId && (
                          <div className="mt-3">
                            <PostFlyerThumb orgId={org.id} flyerId={post.flyerId} size={150} />
                          </div>
                        )}
                        <pre className="mt-3 whitespace-pre-wrap font-sans text-sm leading-relaxed text-white/75">
                          {post.caption}
                        </pre>
                        {post.ctaLabel && (
                          <div className="mt-3 inline-flex rounded-md bg-[#0A66C2] px-3 py-1.5 text-xs font-medium">
                            {post.ctaLabel}
                          </div>
                        )}
                      </div>
                      {slides.length > 0 && (
                        <div className="flex gap-2 overflow-x-auto">
                          {slides.map((s) => (
                            <div
                              key={s.n}
                              className="flex min-h-[160px] min-w-[140px] flex-col justify-between rounded-lg border border-white/10 bg-[var(--ink)] p-3"
                            >
                              <div>
                                <div className="text-[10px] uppercase tracking-wider text-[var(--signal)]">
                                  {s.n}/5
                                </div>
                                <div className="mt-2 font-display text-sm">{s.title}</div>
                              </div>
                              {s.body && <p className="mt-2 text-[11px] text-white/50">{s.body}</p>}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    {(post.status === "PENDING_APPROVAL" || post.status === "SCHEDULED" || post.status === "DRAFT") && (
                      <div className="flex flex-wrap gap-2 border-t border-white/5 px-4 py-3">
                        <form action={approveLinkedInPostAction}>
                          <input type="hidden" name="id" value={post.id} />
                          <input type="hidden" name="mode" value="now" />
                          <Button type="submit" size="sm">
                            Approve & publish
                          </Button>
                        </form>
                        <form action={approveLinkedInPostAction}>
                          <input type="hidden" name="id" value={post.id} />
                          <input type="hidden" name="mode" value="schedule" />
                          <Button type="submit" size="sm" variant="secondary">
                            Schedule
                          </Button>
                        </form>
                        <form action={rejectLinkedInPostAction}>
                          <input type="hidden" name="id" value={post.id} />
                          <Button type="submit" size="sm" variant="ghost">
                            Reject
                          </Button>
                        </form>
                      </div>
                    )}
                  </article>
                );
              })}
              {posts.length === 0 && (
                <p className="text-sm text-white/50">No LinkedIn posts yet — forge a creative or fill the calendar.</p>
              )}
            </div>
          </section>

          <section className="panel rounded-xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-2xl">Company Page setup</h2>
              <form action={generateLinkedInSetupAction}>
                <Button type="submit" size="sm" variant="secondary">
                  AI generate profile
                </Button>
              </form>
            </div>
            <form action={saveLinkedInSetupAction} className="mt-4 grid gap-3 md:grid-cols-2">
              <div className="md:col-span-2">
                <label className="mb-1 block text-xs text-white/50">Tagline</label>
                <Input name="tagline" defaultValue={setup?.tagline || ""} />
              </div>
              <div className="md:col-span-2">
                <label className="mb-1 block text-xs text-white/50">About</label>
                <Textarea name="aboutText" defaultValue={setup?.aboutText || ""} rows={5} />
              </div>
              <div>
                <label className="mb-1 block text-xs text-white/50">Specialties</label>
                <Input name="specialties" defaultValue={setup?.specialties || ""} />
              </div>
              <div>
                <label className="mb-1 block text-xs text-white/50">Website</label>
                <Input name="website" defaultValue={setup?.website || ""} />
              </div>
              <div>
                <label className="mb-1 block text-xs text-white/50">CTA</label>
                <Input name="ctaSuggestion" defaultValue={setup?.ctaSuggestion || "Contact us"} />
              </div>
              <div>
                <label className="mb-1 block text-xs text-white/50">Banner brief</label>
                <Input name="bannerBrief" defaultValue={setup?.bannerBrief || ""} />
              </div>
              <div className="md:col-span-2">
                <label className="mb-1 block text-xs text-white/50">Logo brief</label>
                <Input name="logoBrief" defaultValue={setup?.logoBrief || ""} />
              </div>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="autoPublish" defaultChecked={setup?.autoPublish} />
                Auto-publish when allowed
              </label>
              <label className="flex items-center gap-2 text-sm text-red-200">
                <input type="checkbox" name="pausePosting" defaultChecked={setup?.pausePosting} />
                Pause all LinkedIn posting
              </label>
              <div className="md:col-span-2">
                <Button type="submit">Save LinkedIn setup</Button>
              </div>
            </form>
          </section>

          <section className="panel rounded-xl p-6">
            <h2 className="font-display text-2xl">Network suggestions</h2>
            <p className="mt-2 text-sm text-white/55">
              Suggest only — no auto-follow, no auto-DM. Owner engages manually with approved drafts.
            </p>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              {LINKEDIN_NETWORK_SUGGESTIONS.map((n) => (
                <div key={n.name} className="rounded-xl border border-white/8 bg-black/20 p-4">
                  <div className="text-sm font-medium">{n.name}</div>
                  <Badge tone="steel" className="mt-2">
                    {n.kind}
                  </Badge>
                  <p className="mt-2 text-xs text-white/55">{n.reason}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="panel rounded-xl p-5">
            <h2 className="font-display text-xl">LinkedIn action log</h2>
            <ul className="mt-3 space-y-1 text-xs text-white/50">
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
