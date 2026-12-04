import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import { requireOnboarded } from "@/lib/session";
import { prisma } from "@/lib/db";
import { PageHeader, EmptyState } from "@/components/ui/page-header";
import { Badge } from "@/components/ui/badge";
import { FlyerPreview } from "@/components/flyers/flyer-preview";
import { StartPanel } from "@/components/flyers/start-panel";
import { FlyerCardActions } from "@/components/flyers/flyer-card-actions";
import { businessFromOrg, parseSpec } from "@/lib/flyers/server";
import { starterSpec } from "@/lib/flyers/copy";
import { FORMATS, TEMPLATE_META, type TemplateId } from "@/lib/flyers/types";
import { createFlyerFromGoalAction, createBlankFlyerAction } from "@/lib/actions/flyer-actions";

export default async function StudioPage() {
  const { org } = await requireOnboarded();
  const business = businessFromOrg(org);
  const brandAccent = org.businessProfile?.brandPrimary ?? null;
  const industry = org.businessProfile?.industry ?? "cctv_security";

  const [flyers, posts, emails] = await Promise.all([
    prisma.flyer.findMany({ where: { organizationId: org.id }, orderBy: { updatedAt: "desc" } }),
    prisma.socialPost.groupBy({ by: ["flyerId"], where: { organizationId: org.id, flyerId: { not: null } }, _count: true }),
    prisma.emailLog.groupBy({ by: ["flyerId"], where: { organizationId: org.id, flyerId: { not: null }, status: "SENT" }, _count: true }),
  ]);
  const postCount = Object.fromEntries(posts.map((p) => [p.flyerId!, p._count]));
  const emailCount = Object.fromEntries(emails.map((e) => [e.flyerId!, e._count]));

  const missing = [
    !business.phone && "phone",
    !business.address && "address",
    !business.logoDataUrl && "logo",
  ].filter(Boolean) as string[];

  return (
    <div className="space-y-10">
      <PageHeader
        eyebrow="Flyer Studio"
        title="From a few lines of info to a flyer you can send everywhere."
        description="Pick a goal, paste what you already have, and get a designed flyer. Then promote it on social and email it to leads from the same place."
        actions={
          <form action={createBlankFlyerAction}>
            <button type="submit" className="rounded-md border border-white/12 bg-white/5 px-4 py-2 text-sm text-white/80 transition hover:bg-white/10">
              Start blank
            </button>
          </form>
        }
      />

      {missing.length > 0 && (
        <div className="rounded-xl border border-[var(--signal)]/25 bg-[var(--signal)]/[0.07] px-4 py-3 text-sm text-white/75">
          Flyers look more trustworthy with your <strong>{missing.join(", ")}</strong>. Paste it below or add it in the editor&apos;s Business tab. We remember it for next time.
        </div>
      )}

      <StartPanel base={business} brandAccent={brandAccent} industry={industry} />

      <section>
        <div className="mb-4 flex items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl">Or start from a look</h2>
            <p className="mt-1 text-sm text-white/50">Every sample below already uses your business details.</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-6">
          {(Object.keys(TEMPLATE_META) as TemplateId[]).map((t) => {
            const spec = starterSpec({ goal: "offer", business, template: t, format: "square", brandAccent, industry });
            return (
              <form key={t} action={createFlyerFromGoalAction} className="group">
                <input type="hidden" name="goal" value="offer" />
                <input type="hidden" name="template" value={t} />
                <input type="hidden" name="remember" value="off" />
                <button type="submit" className="block w-full text-left">
                  <div className="overflow-hidden rounded-lg border border-white/10 transition group-hover:-translate-y-0.5 group-hover:border-[var(--signal)]/50 group-hover:shadow-[0_14px_40px_rgba(0,0,0,0.45)]">
                    <FlyerPreview spec={spec} />
                  </div>
                  <div className="mt-2 text-[13px] font-medium">{TEMPLATE_META[t].label}</div>
                  <div className="line-clamp-2 text-[11px] leading-snug text-white/45">{TEMPLATE_META[t].blurb}</div>
                </button>
              </form>
            );
          })}
        </div>
      </section>

      <section>
        <div className="mb-4 flex items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl">Your flyers</h2>
            <p className="mt-1 text-sm text-white/50">Every flyer you have made, and where it has gone.</p>
          </div>
          <Badge tone="steel">{flyers.length} saved</Badge>
        </div>

        {flyers.length === 0 ? (
          <EmptyState
            title="Your first flyer is one click away"
            body="Choose a goal above and press Design it for me. It takes about ten seconds, and you can change anything afterwards."
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {flyers.map((f) => {
              const spec = parseSpec(f.specJson);
              spec.business.logoDataUrl = business.logoDataUrl;
              const fmt = FORMATS[spec.format];
              return (
                <article key={f.id} className="panel flex flex-col overflow-hidden rounded-2xl">
                  <Link href={`/studio/${f.id}`} className="flex h-[240px] items-center justify-center bg-black/30 p-4">
                    <FlyerPreview spec={spec} box={{ w: 300, h: 210 }} className="rounded shadow-[0_12px_30px_rgba(0,0,0,0.45)]" />
                  </Link>
                  <div className="flex flex-1 flex-col gap-2 p-4">
                    <div>
                      <div className="line-clamp-1 font-medium">{f.title}</div>
                      <div className="mt-0.5 text-[11px] text-white/40">
                        {fmt.label} · {TEMPLATE_META[spec.template].label} · edited {formatDistanceToNow(f.updatedAt, { addSuffix: true })}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <Badge tone={postCount[f.id] ? "success" : "default"}>{postCount[f.id] || 0} social posts</Badge>
                      <Badge tone={emailCount[f.id] ? "success" : "default"}>{emailCount[f.id] || 0} emails sent</Badge>
                    </div>
                    <div className="mt-auto border-t border-white/6 pt-2">
                      <FlyerCardActions id={f.id} title={f.title} />
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
