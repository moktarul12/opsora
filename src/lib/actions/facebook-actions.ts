"use server";

import { addDays, startOfDay } from "date-fns";
import { prisma } from "@/lib/db";
import { requireOnboarded } from "@/lib/session";
import { DEMO_FACEBOOK_PAGES, RELATED_PAGE_SEEDS, defaultHashtags, CALENDAR_THEMES } from "@/lib/facebook/demo-pages";
import { runAgent } from "@/lib/ai/router";
import { parseJsonArray } from "@/lib/utils";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

function revalidateFacebook() {
  revalidatePath("/facebook");
  revalidatePath("/marketing");
  revalidatePath("/settings");
  revalidatePath("/inbox");
  revalidatePath("/leads");
}

async function assertCanPost(organizationId: string) {
  const setup = await prisma.facebookPageSetup.findUnique({ where: { organizationId } });
  const org = await prisma.organization.findUnique({ where: { id: organizationId } });
  if (org?.emergencyStop || setup?.pausePosting) {
    throw new Error("Posting is paused. Disable pause / emergency stop in Facebook or Settings.");
  }
  return setup;
}

export async function connectFacebookDemoAction(): Promise<void> {
  const { org } = await requireOnboarded();

  await prisma.integration.upsert({
    where: { organizationId_provider: { organizationId: org.id, provider: "facebook" } },
    create: {
      organizationId: org.id,
      provider: "facebook",
      status: "CONNECTED",
      accountLabel: "Demo Meta account",
      connectedAt: new Date(),
      metadata: JSON.stringify({ mode: "demo", note: "Replace with Meta OAuth after app review" }),
    },
    update: {
      status: "CONNECTED",
      accountLabel: "Demo Meta account",
      connectedAt: new Date(),
      metadata: JSON.stringify({ mode: "demo", note: "Replace with Meta OAuth after app review" }),
    },
  });

  for (const page of DEMO_FACEBOOK_PAGES) {
    await prisma.facebookPage.upsert({
      where: { organizationId_pageId: { organizationId: org.id, pageId: page.pageId } },
      create: {
        organizationId: org.id,
        pageId: page.pageId,
        name: page.name,
        category: page.category,
        followers: page.followers,
        isSelected: false,
        accessHint: "pages_manage_posts, pages_read_engagement",
      },
      update: {
        name: page.name,
        category: page.category,
        followers: page.followers,
      },
    });
  }

  await prisma.facebookPageSetup.upsert({
    where: { organizationId: org.id },
    create: { organizationId: org.id },
    update: {},
  });

  if ((await prisma.relatedPageSuggestion.count({ where: { organizationId: org.id } })) === 0) {
    await prisma.relatedPageSuggestion.createMany({
      data: RELATED_PAGE_SEEDS.map((r) => ({
        organizationId: org.id,
        name: r.name,
        category: r.category,
        reason: r.reason,
        url: r.url,
        outreachDraft: `Hi ${r.name} team — we help Bengaluru businesses with CCTV installs and AMC. Happy to collaborate on safety awareness content if useful.`,
      })),
    });
  }

  await prisma.auditLog.create({
    data: {
      organizationId: org.id,
      action: "facebook.connected",
      detail: "Demo Facebook connection — choose Pages next",
    },
  });

  revalidateFacebook();
  redirect("/facebook?step=pages");
}

export async function disconnectFacebookAction(): Promise<void> {
  const { org } = await requireOnboarded();

  await prisma.integration.updateMany({
    where: { organizationId: org.id, provider: "facebook" },
    data: { status: "DISCONNECTED", accountLabel: null, connectedAt: null },
  });
  await prisma.facebookPage.updateMany({
    where: { organizationId: org.id },
    data: { isSelected: false },
  });
  await prisma.auditLog.create({
    data: { organizationId: org.id, action: "facebook.disconnected", detail: "Owner disconnected Facebook" },
  });
  revalidateFacebook();
}

export async function selectFacebookPagesAction(formData: FormData): Promise<void> {
  const { org } = await requireOnboarded();
  const selected = formData.getAll("pageId").map(String);

  await prisma.facebookPage.updateMany({
    where: { organizationId: org.id },
    data: { isSelected: false },
  });

  if (selected.length) {
    await prisma.facebookPage.updateMany({
      where: { organizationId: org.id, pageId: { in: selected } },
      data: { isSelected: true },
    });
  }

  const names = (
    await prisma.facebookPage.findMany({
      where: { organizationId: org.id, isSelected: true },
    })
  )
    .map((p) => p.name)
    .join(", ");

  await prisma.integration.updateMany({
    where: { organizationId: org.id, provider: "facebook" },
    data: { accountLabel: names || "Facebook connected" },
  });

  await prisma.auditLog.create({
    data: {
      organizationId: org.id,
      action: "facebook.pages_selected",
      detail: selected.join(",") || "none",
    },
  });

  revalidateFacebook();
}

export async function createFacebookPostDraftAction(formData: FormData): Promise<void> {
  const { org } = await requireOnboarded();
  await assertCanPost(org.id);

  const prompt =
    String(formData.get("prompt") || "").trim() ||
    `Write a Facebook Page post for ${org.businessProfile?.legalName || org.name} promoting CCTV installation in Bengaluru. Include a clear CTA for free site inspection.`;

  const result = await runAgent({
    organizationId: org.id,
    agent: "marketing",
    prompt,
    businessName: org.businessProfile?.legalName || org.name,
  });

  const pages = await prisma.facebookPage.findMany({
    where: { organizationId: org.id, isSelected: true },
  });
  const area = parseJsonArray(org.businessProfile?.serviceAreas || "[]")[0];
  const tags = defaultHashtags(org.businessProfile?.city || "Bengaluru", area);

  const captionBody = result.text.slice(0, 900);
  const caption = `${captionBody}\n\n${tags.join(" ")}`;

  await prisma.socialPost.create({
    data: {
      organizationId: org.id,
      platform: "facebook",
      caption,
      visualBrief: "Brand-kit flyer: ink background, amber signal accent, offer as editable text overlay",
      hashtags: JSON.stringify(tags),
      status: org.requireApproval ? "PENDING_APPROVAL" : "SCHEDULED",
      scheduledFor: addDays(new Date(), 0),
      targetPageIds: JSON.stringify(pages.map((p) => p.pageId)),
    },
  });

  await prisma.auditLog.create({
    data: {
      organizationId: org.id,
      action: "facebook.post_drafted",
      detail: "AI drafted Facebook post awaiting approval",
    },
  });

  revalidateFacebook();
}

export async function updateFacebookPostAction(formData: FormData): Promise<void> {
  const { org } = await requireOnboarded();
  const id = String(formData.get("id") || "");
  const caption = String(formData.get("caption") || "").trim();
  const schedule = String(formData.get("scheduledFor") || "");
  if (!id || !caption) return;

  await prisma.socialPost.updateMany({
    where: { id, organizationId: org.id, platform: "facebook" },
    data: {
      caption,
      scheduledFor: schedule ? new Date(schedule) : undefined,
    },
  });

  await prisma.auditLog.create({
    data: { organizationId: org.id, action: "facebook.post_edited", detail: id },
  });
  revalidateFacebook();
}

export async function approveFacebookPostAction(formData: FormData): Promise<void> {
  const { org } = await requireOnboarded();
  await assertCanPost(org.id);

  const id = String(formData.get("id") || "");
  const mode = String(formData.get("mode") || "now"); // now | schedule
  const post = await prisma.socialPost.findFirst({
    where: { id, organizationId: org.id, platform: "facebook" },
  });
  if (!post) return;

  const pages = await prisma.facebookPage.findMany({
    where: { organizationId: org.id, isSelected: true },
  });
  if (!pages.length) throw new Error("Select at least one Facebook Page first.");

  const setup = await prisma.facebookPageSetup.findUnique({ where: { organizationId: org.id } });
  const publishNow = mode === "now" || setup?.autoPublish;

  await prisma.socialPost.update({
    where: { id },
    data: publishNow
      ? {
          status: "PUBLISHED",
          publishedAt: new Date(),
          externalPostId: `demo_fb_${id.slice(-8)}`,
          targetPageIds: JSON.stringify(pages.map((p) => p.pageId)),
          likesCount: Math.floor(Math.random() * 12),
          commentsCount: Math.floor(Math.random() * 4),
        }
      : {
          status: "SCHEDULED",
          scheduledFor: post.scheduledFor || addDays(new Date(), 1),
          targetPageIds: JSON.stringify(pages.map((p) => p.pageId)),
        },
  });

  await prisma.auditLog.create({
    data: {
      organizationId: org.id,
      action: publishNow ? "facebook.post_published" : "facebook.post_scheduled",
      detail: `${id} → ${pages.map((p) => p.name).join(", ")}`,
    },
  });

  revalidateFacebook();
}

export async function rejectFacebookPostAction(formData: FormData): Promise<void> {
  const { org } = await requireOnboarded();
  const id = String(formData.get("id") || "");
  await prisma.socialPost.updateMany({
    where: { id, organizationId: org.id },
    data: { status: "REJECTED" },
  });
  await prisma.auditLog.create({
    data: { organizationId: org.id, action: "facebook.post_rejected", detail: id },
  });
  revalidateFacebook();
}

export async function fillFacebookCalendarAction(): Promise<void> {
  const { org } = await requireOnboarded();
  await assertCanPost(org.id);

  const pages = await prisma.facebookPage.findMany({
    where: { organizationId: org.id, isSelected: true },
  });
  const area = parseJsonArray(org.businessProfile?.serviceAreas || "[]")[0];
  const business = org.businessProfile?.legalName || org.name;
  const start = startOfDay(new Date());

  // Fill ~30 days by repeating weekly themes
  const creates = [];
  for (let d = 0; d < 30; d++) {
    const theme = CALENDAR_THEMES[d % CALENDAR_THEMES.length];
    const tags = defaultHashtags(org.businessProfile?.city || "Bengaluru", area);
    const caption = `${theme.theme}.\n\n${business} — CCTV, IP cameras & AMC across Bengaluru. Comment "QUOTE" or message us for a free site inspection.\n\n${tags.join(" ")}`;
    creates.push({
      organizationId: org.id,
      platform: "facebook",
      caption,
      visualBrief: `${theme.occasion} creative from brand kit`,
      hashtags: JSON.stringify(tags),
      status: "PENDING_APPROVAL" as const,
      scheduledFor: addDays(start, d),
      targetPageIds: JSON.stringify(pages.map((p) => p.pageId)),
    });
  }

  await prisma.socialPost.createMany({ data: creates });
  await prisma.auditLog.create({
    data: {
      organizationId: org.id,
      action: "facebook.calendar_filled",
      detail: "Generated 30-day Facebook content calendar for approval",
    },
  });
  revalidateFacebook();
}

export async function saveFacebookPageSetupAction(formData: FormData): Promise<void> {
  const { org } = await requireOnboarded();
  const aboutText = String(formData.get("aboutText") || "");
  const servicesText = String(formData.get("servicesText") || "");
  const businessHours = String(formData.get("businessHours") || "");
  const contactDetails = String(formData.get("contactDetails") || "");
  const ctaSuggestion = String(formData.get("ctaSuggestion") || "");
  const profileBrief = String(formData.get("profileBrief") || "");
  const coverBrief = String(formData.get("coverBrief") || "");
  const autoPublish = formData.get("autoPublish") === "on";
  const pausePosting = formData.get("pausePosting") === "on";

  const checklist = [
    { item: "About text prepared", auto: true, done: Boolean(aboutText) },
    { item: "Services list prepared", auto: true, done: Boolean(servicesText) },
    { item: "Business hours prepared", auto: true, done: Boolean(businessHours) },
    { item: "Contact details prepared", auto: true, done: Boolean(contactDetails) },
    { item: "CTA button suggestion ready", auto: true, done: Boolean(ctaSuggestion) },
    { item: "Profile picture brief ready — upload manually in Facebook if API blocked", auto: false, done: Boolean(profileBrief) },
    { item: "Cover image brief ready — upload manually in Facebook if API blocked", auto: false, done: Boolean(coverBrief) },
    { item: "Owner confirms CTA button inside Facebook Page settings", auto: false, done: false },
  ];

  await prisma.facebookPageSetup.upsert({
    where: { organizationId: org.id },
    create: {
      organizationId: org.id,
      aboutText,
      servicesText,
      businessHours,
      contactDetails,
      ctaSuggestion,
      profileBrief,
      coverBrief,
      checklist: JSON.stringify(checklist),
      autoPublish,
      pausePosting,
      setupCompleted: true,
    },
    update: {
      aboutText,
      servicesText,
      businessHours,
      contactDetails,
      ctaSuggestion,
      profileBrief,
      coverBrief,
      checklist: JSON.stringify(checklist),
      autoPublish,
      pausePosting,
      setupCompleted: true,
    },
  });

  await prisma.auditLog.create({
    data: {
      organizationId: org.id,
      action: "facebook.page_setup_saved",
      detail: `autoPublish=${autoPublish}; pause=${pausePosting}`,
    },
  });

  revalidateFacebook();
}

export async function generateFacebookPageSetupAction(): Promise<void> {
  const { org } = await requireOnboarded();
  const business = org.businessProfile?.legalName || org.name;
  const city = org.businessProfile?.city || "Bengaluru";
  const phone = org.businessProfile?.phone || "";
  const email = org.businessProfile?.email || "";
  const areas = parseJsonArray(org.businessProfile?.serviceAreas || "[]").join(", ");

  const result = await runAgent({
    organizationId: org.id,
    agent: "marketing",
    prompt: `Write Facebook Page About text (120 words), a short services bullet list, suggested business hours for a CCTV company, and recommend a CTA button (Call now or Get quote) for ${business} in ${city}.`,
    businessName: business,
  });

  await prisma.facebookPageSetup.upsert({
    where: { organizationId: org.id },
    create: {
      organizationId: org.id,
      aboutText: result.text.slice(0, 1200),
      servicesText:
        "• CCTV installation\n• IP camera systems\n• Video door phones\n• AMC & maintenance\n• Free site inspection",
      businessHours: "Mon–Sat 9:30 AM – 7:00 PM · Sunday by appointment",
      contactDetails: [phone, email, city, areas].filter(Boolean).join(" · "),
      ctaSuggestion: "Get quote",
      profileBrief: `${business} logo centered on ink (#0B1C24) with amber (#C4A35A) ring`,
      coverBrief: `Control-room dawn banner with tagline "${org.businessProfile?.tagline || "Eyes that never sleep"}" as editable text`,
      checklist: "[]",
    },
    update: {
      aboutText: result.text.slice(0, 1200),
      servicesText:
        "• CCTV installation\n• IP camera systems\n• Video door phones\n• AMC & maintenance\n• Free site inspection",
      businessHours: "Mon–Sat 9:30 AM – 7:00 PM · Sunday by appointment",
      contactDetails: [phone, email, city, areas].filter(Boolean).join(" · "),
      ctaSuggestion: "Get quote",
      profileBrief: `${business} logo centered on ink (#0B1C24) with amber (#C4A35A) ring`,
      coverBrief: `Control-room dawn banner with tagline "${org.businessProfile?.tagline || "Eyes that never sleep"}" as editable text`,
    },
  });

  await prisma.auditLog.create({
    data: { organizationId: org.id, action: "facebook.page_setup_generated", detail: "AI prepared Page Setup drafts" },
  });
  revalidateFacebook();
}

export async function markRelatedPageFollowedAction(formData: FormData): Promise<void> {
  const { org } = await requireOnboarded();
  const id = String(formData.get("id") || "");
  await prisma.relatedPageSuggestion.updateMany({
    where: { id, organizationId: org.id },
    data: { status: "followed_manual" },
  });
  revalidateFacebook();
}

export async function approveRelatedOutreachAction(formData: FormData): Promise<void> {
  const { org } = await requireOnboarded();
  const id = String(formData.get("id") || "");
  await prisma.relatedPageSuggestion.updateMany({
    where: { id, organizationId: org.id },
    data: { status: "outreach_approved" },
  });
  await prisma.auditLog.create({
    data: {
      organizationId: org.id,
      action: "facebook.related_outreach_approved",
      detail: id,
    },
  });
  revalidateFacebook();
}

export async function seedFacebookCommentLeadsAction(): Promise<void> {
  const { org } = await requireOnboarded();
  const published = await prisma.socialPost.findFirst({
    where: { organizationId: org.id, platform: "facebook", status: "PUBLISHED" },
    orderBy: { publishedAt: "desc" },
  });

  const samples = [
    { authorName: "Ramesh K", body: "How much for 8 cameras for a 3BHK in Whitefield?", isEnquiry: true },
    { authorName: "Society Manager", body: "Do you do apartment common area packages?", isEnquiry: true },
    { authorName: "Priya N", body: "Great tips, thanks!", isEnquiry: false },
  ];

  for (const s of samples) {
    let leadId: string | undefined;
    if (s.isEnquiry) {
      const lead = await prisma.lead.create({
        data: {
          organizationId: org.id,
          companyName: `${s.authorName} (Facebook comment)`,
          contactName: s.authorName,
          category: "facebook_enquiry",
          city: org.businessProfile?.city || "Bengaluru",
          score: 78,
          status: "NEW",
          source: "facebook_comment",
          fitReason: s.body,
          outreachDraft: `Hi ${s.authorName}, thanks for your comment on our Page. We can arrange a free site inspection this week — which area are you in?`,
        },
      });
      leadId = lead.id;
    }

    await prisma.facebookComment.create({
      data: {
        organizationId: org.id,
        postId: published?.id,
        authorName: s.authorName,
        body: s.body,
        isEnquiry: s.isEnquiry,
        leadId,
        replyDraft: s.isEnquiry
          ? `Thanks ${s.authorName}! We'd love to help. Share your area in Bengaluru and we'll book a free site inspection.`
          : `Thank you ${s.authorName}!`,
        status: s.isEnquiry ? "needs_reply" : "acknowledged",
      },
    });

    if (published && s.isEnquiry) {
      await prisma.socialPost.update({
        where: { id: published.id },
        data: { enquiriesCount: { increment: 1 }, commentsCount: { increment: 1 } },
      });
    }
  }

  await prisma.auditLog.create({
    data: {
      organizationId: org.id,
      action: "facebook.comments_synced",
      detail: "Demo comment sync — enquiries linked to leads",
    },
  });
  revalidateFacebook();
}

export async function approveCommentReplyAction(formData: FormData): Promise<void> {
  const { org } = await requireOnboarded();
  const id = String(formData.get("id") || "");
  await prisma.facebookComment.updateMany({
    where: { id, organizationId: org.id },
    data: { status: "replied" },
  });
  await prisma.auditLog.create({
    data: { organizationId: org.id, action: "facebook.comment_reply_approved", detail: id },
  });
  revalidateFacebook();
}
