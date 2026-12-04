"use server";

import { prisma } from "@/lib/db";
import { requireOnboarded } from "@/lib/session";
import { runAgent } from "@/lib/ai/router";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { businessFromOrg, parseSpec, sanitizeSpec } from "@/lib/flyers/server";
import { blankSpec, copyVariants, GOALS, specFromInfo, type CopyVariant, type GoalId } from "@/lib/flyers/copy";
import { parseBusinessInfo } from "@/lib/flyers/parse";
import { buildCaption, flyerTags, WAVES, waveDate, type PromoChannel } from "@/lib/flyers/promote";
import { TEMPLATE_META, type FlyerBusiness, type FlyerSpec, type FormatId, type TemplateId } from "@/lib/flyers/types";

const str = (v: FormDataEntryValue | null) => (typeof v === "string" ? v.trim() : "");

function titleFrom(spec: FlyerSpec) {
  return spec.headline.replace(/\*/g, "").slice(0, 60) || "Untitled flyer";
}

async function rememberBusiness(orgId: string, business: FlyerBusiness) {
  await prisma.businessProfile.update({
    where: { organizationId: orgId },
    data: {
      tagline: business.tagline || undefined,
      phone: business.phone || undefined,
      email: business.email || undefined,
      website: business.website || undefined,
      address: business.address || undefined,
      hours: business.hours || undefined,
    },
  });
}

/* ───────────────────────── create ───────────────────────── */

export async function createFlyerFromGoalAction(formData: FormData): Promise<void> {
  const { org } = await requireOnboarded();
  const goal = (str(formData.get("goal")) || "offer") as GoalId;
  const template = str(formData.get("template")) as TemplateId;
  const format = str(formData.get("format")) as FormatId;
  const pasted = str(formData.get("pasted"));
  const remember = formData.get("remember") !== "off";

  const parsed = pasted ? parseBusinessInfo(pasted) : null;
  const spec = specFromInfo({
    goal: GOALS.some((g) => g.id === goal) ? goal : "offer",
    base: businessFromOrg(org),
    parsed,
    template: template && template in TEMPLATE_META ? template : undefined,
    format: format || undefined,
    brandAccent: org.businessProfile?.brandPrimary,
    industry: org.businessProfile?.industry,
  });
  if (parsed && remember && org.businessProfile) await rememberBusiness(org.id, spec.business);

  const flyer = await prisma.flyer.create({
    data: {
      organizationId: org.id,
      title: titleFrom(spec),
      format: spec.format,
      template: spec.template,
      goal,
      specJson: JSON.stringify(stripLogo(spec)),
    },
  });
  await prisma.auditLog.create({ data: { organizationId: org.id, action: "flyer.created", detail: flyer.id } });
  revalidatePath("/studio");
  redirect(`/studio/${flyer.id}`);
}

export async function createBlankFlyerAction(): Promise<void> {
  const { org } = await requireOnboarded();
  const spec = blankSpec(businessFromOrg(org), org.businessProfile?.brandPrimary);
  const flyer = await prisma.flyer.create({
    data: { organizationId: org.id, title: "Untitled flyer", format: spec.format, template: spec.template, specJson: JSON.stringify(stripLogo(spec)) },
  });
  revalidatePath("/studio");
  redirect(`/studio/${flyer.id}`);
}

function stripLogo(spec: FlyerSpec): FlyerSpec {
  return { ...spec, business: { ...spec.business, logoDataUrl: undefined } };
}

/* ───────────────────────── save / duplicate / delete ───────────────────────── */

export async function saveFlyerAction(id: string, input: unknown, title?: string): Promise<{ ok: boolean; savedAt: number }> {
  const { org } = await requireOnboarded();
  const flyer = await prisma.flyer.findFirst({ where: { id, organizationId: org.id } });
  if (!flyer) return { ok: false, savedAt: Date.now() };
  const spec = stripLogo(sanitizeSpec(input));
  await prisma.flyer.update({
    where: { id },
    data: {
      specJson: JSON.stringify(spec),
      format: spec.format,
      template: spec.template,
      title: (title || "").trim().slice(0, 80) || titleFrom(spec),
    },
  });
  revalidatePath("/studio");
  return { ok: true, savedAt: Date.now() };
}

export async function duplicateFlyerAction(formData: FormData): Promise<void> {
  const { org } = await requireOnboarded();
  const id = str(formData.get("id"));
  const src = await prisma.flyer.findFirst({ where: { id, organizationId: org.id } });
  if (!src) return;
  const copy = await prisma.flyer.create({
    data: { organizationId: org.id, title: `${src.title} (copy)`.slice(0, 80), format: src.format, template: src.template, goal: src.goal, specJson: src.specJson },
  });
  revalidatePath("/studio");
  redirect(`/studio/${copy.id}`);
}

export async function deleteFlyerAction(formData: FormData): Promise<void> {
  const { org } = await requireOnboarded();
  const id = str(formData.get("id"));
  await prisma.flyer.deleteMany({ where: { id, organizationId: org.id } });
  await prisma.auditLog.create({ data: { organizationId: org.id, action: "flyer.deleted", detail: id } });
  revalidatePath("/studio");
}

/* ───────────────────────── business kit ───────────────────────── */

export async function saveBusinessKitAction(input: Partial<FlyerBusiness>): Promise<{ ok: boolean }> {
  const { org } = await requireOnboarded();
  const clean = (v: unknown, n = 200) => (typeof v === "string" ? v.trim().slice(0, n) : undefined);
  const logo = typeof input.logoDataUrl === "string" && input.logoDataUrl.startsWith("data:image/") && input.logoDataUrl.length < 700_000 ? input.logoDataUrl : undefined;
  await prisma.businessProfile.update({
    where: { organizationId: org.id },
    data: {
      tagline: clean(input.tagline, 120),
      phone: clean(input.phone, 40),
      email: clean(input.email, 120),
      website: clean(input.website, 120),
      address: clean(input.address, 220),
      hours: clean(input.hours, 120),
      logoUrl: logo,
    },
  });
  revalidatePath("/studio");
  return { ok: true };
}

/* ───────────────────────── AI copy ───────────────────────── */

export async function aiCopyAction(input: unknown): Promise<{ mode: "live" | "local"; variants: CopyVariant[] }> {
  const { org } = await requireOnboarded();
  const spec = sanitizeSpec(input);
  const local = copyVariants(spec);
  try {
    const res = await runAgent({
      organizationId: org.id,
      agent: "marketing",
      businessName: spec.business.name,
      prompt: `Rewrite this flyer copy in three angles (Urgency, Trust, Benefit) for ${spec.business.name} in ${spec.business.areas || "Bengaluru"}. Reply ONLY with a JSON array of 3 objects with keys angle, why, headline, subhead, cta. Wrap 1-3 key words of each headline in *asterisks*. Headline max 9 words, subhead max 22 words, cta max 4 words. Current headline: "${spec.headline}". Current subhead: "${spec.subhead}".`,
    });
    if (res.mode === "live") {
      const match = res.text.match(/\[[\s\S]*\]/);
      if (match) {
        const arr = JSON.parse(match[0]) as Partial<CopyVariant>[];
        const variants = arr
          .filter((v) => v.headline && v.subhead)
          .slice(0, 3)
          .map((v, i) => ({
            angle: String(v.angle || local[i]?.angle || "Option"),
            why: String(v.why || ""),
            headline: String(v.headline).slice(0, 120),
            subhead: String(v.subhead).slice(0, 240),
            cta: String(v.cta || spec.cta).slice(0, 30),
          }));
        if (variants.length) return { mode: "live", variants };
      }
    }
  } catch {
    // fall through to local angles
  }
  return { mode: "local", variants: local };
}

/* ───────────────────────── promote ───────────────────────── */

export async function promoteFlyerAction(input: {
  flyerId: string;
  channels: PromoChannel[];
  plan: "single" | "waves";
}): Promise<{ ok: boolean; created: number; error?: string }> {
  const { org } = await requireOnboarded();
  const flyer = await prisma.flyer.findFirst({ where: { id: input.flyerId, organizationId: org.id } });
  if (!flyer) return { ok: false, created: 0, error: "Flyer not found" };
  const spec = parseSpec(flyer.specJson);
  const targets = input.channels.filter((c): c is "facebook" | "instagram" | "linkedin" => ["facebook", "instagram", "linkedin"].includes(c));
  if (!targets.length) return { ok: false, created: 0, error: "Pick at least one social channel" };

  const waves = input.plan === "waves" ? WAVES : WAVES.slice(0, 1);
  const base = new Date();
  let created = 0;
  const campaign = await prisma.campaign.create({
    data: {
      organizationId: org.id,
      title: `Flyer: ${flyer.title}`.slice(0, 80),
      occasion: "Flyer promotion",
      brief: `Promotion of flyer "${flyer.title}" across ${targets.join(", ")}`,
      status: "PENDING_APPROVAL",
      platforms: JSON.stringify(targets),
    },
  });

  for (const channel of targets) {
    const caption = buildCaption(channel, spec);
    const tags = flyerTags(spec, channel === "instagram" ? 10 : channel === "linkedin" ? 3 : 5);
    for (const wave of waves) {
      const prefix = wave.label === "Launch" ? "" : wave.label === "Reminder" ? "Reminder: " : "Last call: ";
      await prisma.socialPost.create({
        data: {
          organizationId: org.id,
          campaignId: campaign.id,
          platform: channel,
          format: channel === "linkedin" ? "thought_leadership" : channel === "instagram" ? spec.format : "feed",
          articleTitle: channel === "linkedin" ? spec.headline.replace(/\*/g, "").slice(0, 100) : null,
          caption: prefix + caption,
          hashtags: JSON.stringify(tags),
          visualBrief: `Flyer: ${flyer.title}`,
          flyerId: flyer.id,
          ctaLabel: spec.cta || null,
          status: "PENDING_APPROVAL",
          scheduledFor: waveDate(base, wave),
        },
      });
      created++;
    }
  }
  await prisma.flyer.update({ where: { id: flyer.id }, data: { status: "promoted" } });
  await prisma.auditLog.create({
    data: { organizationId: org.id, action: "flyer.promotion_drafted", detail: `${flyer.id}: ${created} posts` },
  });
  revalidatePath("/studio");
  revalidatePath("/social");
  revalidatePath("/facebook");
  revalidatePath("/linkedin");
  return { ok: true, created };
}
