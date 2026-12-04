"use server";

import { prisma } from "@/lib/db";
import { requireOnboarded } from "@/lib/session";
import { runAgent } from "@/lib/ai/router";
import { defaultHashtags } from "@/lib/facebook/demo-pages";
import { parseJsonArray } from "@/lib/utils";
import { revalidatePath } from "next/cache";

export async function adaptCampaignEverywhereAction(formData: FormData): Promise<void> {
  const { org } = await requireOnboarded();
  const idea =
    String(formData.get("idea") || "").trim() ||
    "Free CCTV site inspection for Bengaluru apartments and offices this week";

  const business = org.businessProfile?.legalName || org.name;
  const area = parseJsonArray(org.businessProfile?.serviceAreas || "[]")[0];
  const fbTags = defaultHashtags(org.businessProfile?.city || "Bengaluru", area);

  const result = await runAgent({
    organizationId: org.id,
    agent: "marketing",
    prompt: `Create three channel adaptations of this campaign idea for ${business}: Facebook (warm local), LinkedIn (B2B facility managers), Instagram caption (short + visual). Idea: ${idea}`,
    businessName: business,
  });

  const campaign = await prisma.campaign.create({
    data: {
      organizationId: org.id,
      title: idea.slice(0, 80),
      occasion: "Multi-channel",
      brief: result.text.slice(0, 600),
      status: "PENDING_APPROVAL",
      platforms: JSON.stringify(["facebook", "linkedin", "instagram"]),
    },
  });

  const chunks = result.text.split(/\n{2,}/).filter(Boolean);
  const fbCaption = chunks[0] || result.text;
  const liCaption = chunks[1] || result.text;
  const igCaption = chunks[2] || result.text;

  await prisma.socialPost.createMany({
    data: [
      {
        organizationId: org.id,
        campaignId: campaign.id,
        platform: "facebook",
        format: "feed",
        caption: `${fbCaption.slice(0, 900)}\n\n${fbTags.join(" ")}`,
        hashtags: JSON.stringify(fbTags),
        visualBrief: "Warm local flyer, amber CTA strip",
        status: "PENDING_APPROVAL",
      },
      {
        organizationId: org.id,
        campaignId: campaign.id,
        platform: "linkedin",
        format: "thought_leadership",
        articleTitle: idea.slice(0, 100),
        caption: `${liCaption.slice(0, 1100)}\n\n#FacilityManagement #CCTV #BengaluruBusiness`,
        hashtags: JSON.stringify(["#FacilityManagement", "#CCTV", "#BengaluruBusiness"]),
        visualBrief: "B2B document-style graphic",
        status: "PENDING_APPROVAL",
        ctaLabel: "Book site inspection",
      },
      {
        organizationId: org.id,
        campaignId: campaign.id,
        platform: "instagram",
        format: "square",
        caption: `${igCaption.slice(0, 500)}\n\n${fbTags.slice(0, 4).join(" ")}`,
        hashtags: JSON.stringify(fbTags.slice(0, 4)),
        visualBrief: "Square brand kit still — Phase 2 publish",
        status: "DRAFT",
      },
    ],
  });

  await prisma.auditLog.create({
    data: {
      organizationId: org.id,
      action: "social.multi_channel_drafted",
      detail: campaign.id,
    },
  });

  revalidatePath("/social");
  revalidatePath("/facebook");
  revalidatePath("/linkedin");
  revalidatePath("/marketing");
}
