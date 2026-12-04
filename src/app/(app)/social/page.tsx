import Link from "next/link";
import { PostFlyerThumb } from "@/components/flyers/post-flyer-thumb";
import { format } from "date-fns";
import { requireOnboarded } from "@/lib/session";
import { prisma } from "@/lib/db";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { adaptCampaignEverywhereAction } from "@/lib/actions/social-actions";
import { getSocialIntegrationConfigs } from "@/lib/integrations/config";
import { parseConnectionMode } from "@/lib/integrations/types";
import { PageHeader } from "@/components/ui/page-header";

export default async function SocialHqPage() {
  const { org } = await requireOnboarded();

  const [integrations, posts, campaigns] = await Promise.all([
    prisma.integration.findMany({
      where: {
        organizationId: org.id,
        provider: { in: ["facebook", "linkedin", "instagram"] },
      },
    }),
    prisma.socialPost.findMany({
      where: { organizationId: org.id },
      orderBy: { createdAt: "desc" },
      take: 24,
    }),
    prisma.campaign.findMany({
      where: { organizationId: org.id },
      orderBy: { createdAt: "desc" },
      take: 6,
    }),
  ]);

  const byProvider = Object.fromEntries(integrations.map((i) => [i.provider, i]));
  const configs = getSocialIntegrationConfigs();

  const byPlatform = posts.reduce<Record<string, number>>((acc, p) => {
    acc[p.platform] = (acc[p.platform] || 0) + 1;
    return acc;
  }, {});

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Social HQ"
        title="One idea. Every channel. Your approval."
        description="Orchestrate Facebook local warmth, LinkedIn B2B authority, and Instagram visuals from one command — with honest demo vs live connection states."
      />

      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-50">
        <strong>Honest status:</strong> unless a channel badge says <em>Live OAuth</em>, Connect is a
        local simulation. No tokens are sent to Meta or LinkedIn. Real publishing needs app
        credentials + platform review.
      </div>

      <section className="grid gap-4 md:grid-cols-3">
        {[
          {
            name: "Facebook",
            href: "/facebook",
            provider: "facebook" as const,
            blurb: "Pages, 30-day calendar, comments → leads",
            accent: "#1877F2",
          },
          {
            name: "LinkedIn",
            href: "/linkedin",
            provider: "linkedin" as const,
            blurb: "Carousels, thought leadership, company setup",
            accent: "#0A66C2",
          },
          {
            name: "Instagram",
            href: "/social",
            provider: "instagram" as const,
            blurb: "Draft captions now · live publish via Meta Graph later",
            accent: "#E1306C",
          },
        ].map((card) => {
          const row = byProvider[card.provider];
          const mode = parseConnectionMode(row?.metadata, row?.status || "DISCONNECTED");
          const cfg = configs.find((c) => c.provider === card.provider);
          return (
            <Link
              key={card.name}
              href={card.href}
              className="panel group rounded-xl p-5 transition hover:border-white/20"
              style={{ boxShadow: `inset 0 0 0 1px ${card.accent}33` }}
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-2xl" style={{ color: card.accent }}>
                  {card.name}
                </h2>
                <Badge
                  tone={mode === "live" ? "success" : mode === "demo" ? "signal" : "default"}
                >
                  {mode === "live" ? "Live OAuth" : mode === "demo" ? "Demo only" : "Off"}
                </Badge>
              </div>
              <p className="mt-3 text-sm text-white/60">{card.blurb}</p>
              <p className="mt-2 text-[11px] text-white/40">
                {cfg?.oauthReady ? "Env ready for live OAuth" : `Needs ${cfg?.missingEnv[0] || "credentials"}`}
              </p>
              <p className="mt-3 text-xs text-white/40 group-hover:text-[var(--signal)]">
                Open studio →
              </p>
            </Link>
          );
        })}
      </section>

      <section className="panel rounded-xl p-6">
        <h2 className="font-display text-2xl">Adapt everywhere</h2>
        <p className="mt-2 text-sm text-white/55">
          Write one campaign idea. Opsora drafts Facebook, LinkedIn, and Instagram versions for
          approval — different tone per channel.
        </p>
        <form action={adaptCampaignEverywhereAction} className="mt-4 space-y-3">
          <Textarea
            name="idea"
            placeholder="Diwali home-security campaign with free inspection for apartments in Whitefield & HSR"
            rows={3}
          />
          <Button type="submit" size="lg">
            Generate multi-channel pack
          </Button>
        </form>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        {Object.entries(byPlatform).map(([platform, count]) => (
          <div key={platform} className="panel rounded-xl px-4 py-4">
            <div className="text-xs uppercase tracking-wider text-[var(--muted)]">{platform}</div>
            <div className="mt-1 font-display text-3xl">{count}</div>
            <div className="text-xs text-white/45">posts in workspace</div>
          </div>
        ))}
        {Object.keys(byPlatform).length === 0 && (
          <div className="panel rounded-xl p-4 text-sm text-white/50 sm:col-span-3">
            No social posts yet — connect a channel or generate a multi-channel pack.
          </div>
        )}
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="panel rounded-xl p-5">
          <h2 className="font-display text-xl">Recent campaigns</h2>
          <ul className="mt-4 space-y-3">
            {campaigns.map((c) => (
              <li key={c.id} className="border-b border-white/5 pb-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-medium">{c.title}</div>
                  <Badge>{c.status}</Badge>
                </div>
                <p className="mt-1 line-clamp-2 text-xs text-white/50">{c.brief}</p>
              </li>
            ))}
          </ul>
        </div>
        <div className="panel rounded-xl p-5">
          <h2 className="font-display text-xl">Latest drafts & publishes</h2>
          <ul className="mt-4 space-y-3">
            {posts.slice(0, 8).map((p) => (
              <li key={p.id} className="flex items-start justify-between gap-3 border-b border-white/5 pb-3">
                <PostFlyerThumb orgId={org.id} flyerId={p.flyerId} size={64} />
                <div className="min-w-0 flex-1">
                  <div className="flex gap-2">
                    <Badge tone="steel">{p.platform}</Badge>
                    <Badge>{p.status}</Badge>
                    <Badge tone="signal">{p.format}</Badge>
                  </div>
                  <p className="mt-2 line-clamp-2 text-xs text-white/65">{p.caption}</p>
                </div>
                <span className="shrink-0 text-[10px] text-white/35">
                  {format(p.createdAt, "dd MMM")}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="rounded-xl border border-dashed border-white/15 p-6 text-sm text-white/55">
        <strong className="text-white/80">Promise carefully:</strong> sell “AI prepares and publishes
        your social content” — not “AI grows your followers.” Public Meta/LinkedIn launch needs app
        review; pilot with Pages your team manages.
      </section>
    </div>
  );
}
