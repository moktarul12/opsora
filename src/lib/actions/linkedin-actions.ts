"use server";

import { addDays, startOfDay } from "date-fns";
import { prisma } from "@/lib/db";
import { requireOnboarded } from "@/lib/session";
import {
  DEMO_LINKEDIN_ORGS,
  LINKEDIN_B2B_CALENDAR,
  carouselForTheme,
} from "@/lib/linkedin/demo";
import { runAgent } from "@/lib/ai/router";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

function revalidateLi() {
  revalidatePath("/linkedin");
  revalidatePath("/social");
  revalidatePath("/facebook");
  revalidatePath("/marketing");
  revalidatePath("/settings");
}

async function assertLiCanPost(organizationId: string) {
  const setup = await prisma.linkedInProfileSetup.findUnique({ where: { organizationId } });
  const org = await prisma.organization.findUnique({ where: { id: organizationId } });
  if (org?.emergencyStop || setup?.pausePosting) {
    throw new Error("LinkedIn posting paused. Turn off pause / emergency stop first.");
  }
  return setup;
}

export async function connectLinkedInDemoAction(): Promise<void> {
  const { org } = await requireOnboarded();

  await prisma.integration.upsert({
    where: { organizationId_provider: { organizationId: org.id, provider: "linkedin" } },
    create: {
      organizationId: org.id,
      provider: "linkedin",
      status: "CONNECTED",
      accountLabel: "Demo LinkedIn company admin",
      connectedAt: new Date(),
      metadata: JSON.stringify({ mode: "demo", note: "Swap for LinkedIn OAuth after partner app approval" }),
    },
    update: {
      status: "CONNECTED",
      accountLabel: "Demo LinkedIn company admin",
      connectedAt: new Date(),
    },
  });

  for (const page of DEMO_LINKEDIN_ORGS) {
    await prisma.linkedInOrganization.upsert({
      where: { organizationId_urn: { organizationId: org.id, urn: page.urn } },
      create: {
        organizationId: org.id,
        urn: page.urn,
        name: page.name,
        industry: page.industry,
        followers: page.followers,
        isSelected: false,
      },
      update: {
        name: page.name,
        industry: page.industry,
        followers: page.followers,
      },
    });
  }

  await prisma.linkedInProfileSetup.upsert({
    where: { organizationId: org.id },
    create: { organizationId: org.id },
    update: {},
  });

  await prisma.auditLog.create({
    data: {
      organizationId: org.id,
      action: "linkedin.connected",
      detail: "Demo LinkedIn connection — select company pages",
    },
  });

  revalidateLi();
  redirect("/linkedin?step=pages");
}

export async function disconnectLinkedInAction(): Promise<void> {
  const { org } = await requireOnboarded();
  await prisma.integration.updateMany({
    where: { organizationId: org.id, provider: "linkedin" },
    data: { status: "DISCONNECTED", accountLabel: null, connectedAt: null },
  });
  await prisma.linkedInOrganization.updateMany({
    where: { organizationId: org.id },
    data: { isSelected: false },
  });
  await prisma.auditLog.create({
    data: { organizationId: org.id, action: "linkedin.disconnected", detail: "Owner disconnected LinkedIn" },
  });
  revalidateLi();
}

export async function selectLinkedInPagesAction(formData: FormData): Promise<void> {
  const { org } = await requireOnboarded();
  const selected = formData.getAll("urn").map(String);

  await prisma.linkedInOrganization.updateMany({
    where: { organizationId: org.id },
    data: { isSelected: false },
  });
  if (selected.length) {
    await prisma.linkedInOrganization.updateMany({
      where: { organizationId: org.id, urn: { in: selected } },
      data: { isSelected: true },
    });
  }

  const names = (
    await prisma.linkedInOrganization.findMany({
      where: { organizationId: org.id, isSelected: true },
    })
  )
    .map((p) => p.name)
    .join(", ");

  await prisma.integration.updateMany({
    where: { organizationId: org.id, provider: "linkedin" },
    data: { accountLabel: names || "LinkedIn connected" },
  });

  await prisma.auditLog.create({
    data: { organizationId: org.id, action: "linkedin.pages_selected", detail: selected.join(",") },
  });
  revalidateLi();
}

export async function draftLinkedInCreativeAction(formData: FormData): Promise<void> {
  const { org } = await requireOnboarded();
  await assertLiCanPost(org.id);

  const format = String(formData.get("format") || "carousel");
  const topic =
    String(formData.get("topic") || "").trim() ||
    "B2B CCTV thought leadership for Bengaluru facility managers";

  const business = org.businessProfile?.legalName || org.name;
  const result = await runAgent({
    organizationId: org.id,
    agent: "marketing",
    prompt: `Write a LinkedIn ${format} for ${business}. Topic: ${topic}. Professional B2B tone, no hashtag spam (max 3), clear CTA for site inspection. If carousel, outline 5 slide titles.`,
    businessName: business,
  });

  const pages = await prisma.linkedInOrganization.findMany({
    where: { organizationId: org.id, isSelected: true },
  });

  const slides = format === "carousel" ? carouselForTheme(topic, business) : [];
  const hashtags = ["#FacilityManagement", "#CCTV", "#BengaluruBusiness"];

  const asset = await prisma.linkedInCreativeAsset.create({
    data: {
      organizationId: org.id,
      kind: format,
      title: topic.slice(0, 120),
      slidesJson: JSON.stringify(slides),
      hook: result.text.split("\n")[0]?.slice(0, 180) || topic,
      body: result.text.slice(0, 1800),
      status: "ready",
    },
  });

  await prisma.socialPost.create({
    data: {
      organizationId: org.id,
      platform: "linkedin",
      format,
      articleTitle: topic.slice(0, 120),
      caption: `${result.text.slice(0, 1100)}\n\n${hashtags.join(" ")}`,
      visualBrief:
        format === "carousel"
          ? "5-slide document carousel, steel/ink palette, large type, no fake logos"
          : "Single image with editable CTA strip",
      hashtags: JSON.stringify(hashtags),
      carouselJson: JSON.stringify(slides),
      ctaLabel: "Book site inspection",
      status: org.requireApproval ? "PENDING_APPROVAL" : "SCHEDULED",
      scheduledFor: new Date(),
      targetPageIds: JSON.stringify(pages.map((p) => p.urn)),
    },
  });

  await prisma.auditLog.create({
    data: {
      organizationId: org.id,
      action: "linkedin.creative_drafted",
      detail: `${format}:${asset.id}`,
    },
  });

  revalidateLi();
}

export async function approveLinkedInPostAction(formData: FormData): Promise<void> {
  const { org } = await requireOnboarded();
  await assertLiCanPost(org.id);
  const id = String(formData.get("id") || "");
  const mode = String(formData.get("mode") || "now");

  const pages = await prisma.linkedInOrganization.findMany({
    where: { organizationId: org.id, isSelected: true },
  });
  if (!pages.length) throw new Error("Select a LinkedIn company page first.");

  const setup = await prisma.linkedInProfileSetup.findUnique({ where: { organizationId: org.id } });
  const publishNow = mode === "now" || setup?.autoPublish;

  await prisma.socialPost.updateMany({
    where: { id, organizationId: org.id, platform: "linkedin" },
    data: publishNow
      ? {
          status: "PUBLISHED",
          publishedAt: new Date(),
          externalPostId: `demo_li_${id.slice(-8)}`,
          targetPageIds: JSON.stringify(pages.map((p) => p.urn)),
          likesCount: 8 + Math.floor(Math.random() * 40),
          commentsCount: Math.floor(Math.random() * 9),
          enquiriesCount: Math.floor(Math.random() * 3),
        }
      : {
          status: "SCHEDULED",
          scheduledFor: addDays(new Date(), 1),
          targetPageIds: JSON.stringify(pages.map((p) => p.urn)),
        },
  });

  await prisma.auditLog.create({
    data: {
      organizationId: org.id,
      action: publishNow ? "linkedin.post_published" : "linkedin.post_scheduled",
      detail: `${id} → ${pages.map((p) => p.name).join(", ")}`,
    },
  });
  revalidateLi();
}

export async function rejectLinkedInPostAction(formData: FormData): Promise<void> {
  const { org } = await requireOnboarded();
  const id = String(formData.get("id") || "");
  await prisma.socialPost.updateMany({
    where: { id, organizationId: org.id, platform: "linkedin" },
    data: { status: "REJECTED" },
  });
  revalidateLi();
}

export async function fillLinkedInCalendarAction(): Promise<void> {
  const { org } = await requireOnboarded();
  await assertLiCanPost(org.id);
  const business = org.businessProfile?.legalName || org.name;
  const pages = await prisma.linkedInOrganization.findMany({
    where: { organizationId: org.id, isSelected: true },
  });
  const start = startOfDay(new Date());
  const creates = [];

  for (let i = 0; i < 28; i++) {
    const theme = LINKEDIN_B2B_CALENDAR[i % LINKEDIN_B2B_CALENDAR.length];
    const slides = theme.format === "carousel" ? carouselForTheme(theme.title, business) : [];
    creates.push({
      organizationId: org.id,
      platform: "linkedin",
      format: theme.format,
      articleTitle: theme.title,
      caption: `${theme.hook}\n\n${theme.title}\n\n${business} designs CCTV for offices, warehouses and apartments across Bengaluru.\n\nComment SITE for a free inspection.\n\n#FacilityManagement #CCTV #BengaluruBusiness`,
      visualBrief: `${theme.format} creative — ink/steel, large typography`,
      hashtags: JSON.stringify(["#FacilityManagement", "#CCTV", "#BengaluruBusiness"]),
      carouselJson: JSON.stringify(slides),
      ctaLabel: "Book site inspection",
      status: "PENDING_APPROVAL" as const,
      scheduledFor: addDays(start, i),
      targetPageIds: JSON.stringify(pages.map((p) => p.urn)),
    });
  }

  await prisma.socialPost.createMany({ data: creates });
  await prisma.auditLog.create({
    data: {
      organizationId: org.id,
      action: "linkedin.calendar_filled",
      detail: "28-day B2B LinkedIn calendar generated",
    },
  });
  revalidateLi();
}

export async function generateLinkedInSetupAction(): Promise<void> {
  const { org } = await requireOnboarded();
  const business = org.businessProfile?.legalName || org.name;
  const result = await runAgent({
    organizationId: org.id,
    agent: "marketing",
    prompt: `Write a LinkedIn Company Page tagline (12 words), About section (150 words), and 5 specialties for ${business}, a CCTV company in Bengaluru targeting facility managers and associations.`,
    businessName: business,
  });

  await prisma.linkedInProfileSetup.upsert({
    where: { organizationId: org.id },
    create: {
      organizationId: org.id,
      tagline: "CCTV systems that facility teams can trust",
      aboutText: result.text.slice(0, 1400),
      specialties: "CCTV installation · IP cameras · Warehouse security · AMC · Site inspection",
      website: org.businessProfile?.website || "",
      ctaSuggestion: "Contact us",
      bannerBrief: "Wide ink banner, amber signal line, editable tagline, no fake people stock",
      logoBrief: "Clean logo on dark field with steel accent ring",
      checklist: JSON.stringify([
        { item: "Tagline drafted", auto: true },
        { item: "About drafted", auto: true },
        { item: "Specialties drafted", auto: true },
        { item: "Owner uploads logo/banner in LinkedIn if API limited", auto: false },
        { item: "Owner confirms CTA button in LinkedIn admin", auto: false },
      ]),
      setupCompleted: true,
    },
    update: {
      tagline: "CCTV systems that facility teams can trust",
      aboutText: result.text.slice(0, 1400),
      specialties: "CCTV installation · IP cameras · Warehouse security · AMC · Site inspection",
      ctaSuggestion: "Contact us",
      bannerBrief: "Wide ink banner, amber signal line, editable tagline",
      logoBrief: "Clean logo on dark field with steel accent ring",
      setupCompleted: true,
    },
  });

  await prisma.auditLog.create({
    data: { organizationId: org.id, action: "linkedin.setup_generated", detail: "Company page setup drafts ready" },
  });
  revalidateLi();
}

export async function saveLinkedInSetupAction(formData: FormData): Promise<void> {
  const { org } = await requireOnboarded();
  await prisma.linkedInProfileSetup.upsert({
    where: { organizationId: org.id },
    create: {
      organizationId: org.id,
      tagline: String(formData.get("tagline") || ""),
      aboutText: String(formData.get("aboutText") || ""),
      specialties: String(formData.get("specialties") || ""),
      website: String(formData.get("website") || ""),
      ctaSuggestion: String(formData.get("ctaSuggestion") || ""),
      bannerBrief: String(formData.get("bannerBrief") || ""),
      logoBrief: String(formData.get("logoBrief") || ""),
      autoPublish: formData.get("autoPublish") === "on",
      pausePosting: formData.get("pausePosting") === "on",
      setupCompleted: true,
    },
    update: {
      tagline: String(formData.get("tagline") || ""),
      aboutText: String(formData.get("aboutText") || ""),
      specialties: String(formData.get("specialties") || ""),
      website: String(formData.get("website") || ""),
      ctaSuggestion: String(formData.get("ctaSuggestion") || ""),
      bannerBrief: String(formData.get("bannerBrief") || ""),
      logoBrief: String(formData.get("logoBrief") || ""),
      autoPublish: formData.get("autoPublish") === "on",
      pausePosting: formData.get("pausePosting") === "on",
      setupCompleted: true,
    },
  });
  revalidateLi();
}

export async function crossPostToLinkedInAction(formData: FormData): Promise<void> {
  const { org } = await requireOnboarded();
  const sourceId = String(formData.get("sourceId") || "");
  const source = await prisma.socialPost.findFirst({
    where: { id: sourceId, organizationId: org.id },
  });
  if (!source) return;

  const pages = await prisma.linkedInOrganization.findMany({
    where: { organizationId: org.id, isSelected: true },
  });

  // Rewrite tone for LinkedIn B2B
  const result = await runAgent({
    organizationId: org.id,
    agent: "marketing",
    prompt: `Rewrite this social post for LinkedIn company page (B2B, facility managers). Keep CTA. Max 3 hashtags.\n\n${source.caption}`,
    businessName: org.businessProfile?.legalName || org.name,
  });

  await prisma.socialPost.create({
    data: {
      organizationId: org.id,
      platform: "linkedin",
      format: "cross_post",
      articleTitle: "Adapted from Facebook/campaign",
      caption: result.text.slice(0, 1400),
      visualBrief: source.visualBrief,
      hashtags: JSON.stringify(["#FacilityManagement", "#CCTV", "#BengaluruBusiness"]),
      status: "PENDING_APPROVAL",
      targetPageIds: JSON.stringify(pages.map((p) => p.urn)),
      scheduledFor: new Date(),
    },
  });

  await prisma.auditLog.create({
    data: {
      organizationId: org.id,
      action: "linkedin.cross_post_drafted",
      detail: `from:${sourceId}`,
    },
  });
  revalidateLi();
}

