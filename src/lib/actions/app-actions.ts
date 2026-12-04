"use server";

import { prisma } from "@/lib/db";
import { requireOnboarded } from "@/lib/session";
import { runAgent } from "@/lib/ai/router";
import type { AgentKey } from "@/lib/agents";
import { revalidatePath } from "next/cache";

export async function askManagerAction(formData: FormData) {
  const { org } = await requireOnboarded();
  const prompt = String(formData.get("prompt") || "").trim();
  const agent = (String(formData.get("agent") || "business_manager") as AgentKey) || "business_manager";
  if (!prompt) return { error: "Ask something first." };

  const result = await runAgent({
    organizationId: org.id,
    agent,
    prompt,
    businessName: org.businessProfile?.legalName || org.name,
  });

  revalidatePath("/dashboard");
  revalidatePath("/manager");
  revalidatePath("/workforce");
  return result;
}

export async function completeTaskAction(formData: FormData): Promise<void> {
  const { org } = await requireOnboarded();
  const id = String(formData.get("id") || "");
  await prisma.task.updateMany({
    where: { id, organizationId: org.id },
    data: { status: "DONE", completedAt: new Date() },
  });
  revalidatePath("/dashboard");
}

export async function approvePostAction(formData: FormData): Promise<void> {
  const { org } = await requireOnboarded();
  const id = String(formData.get("id") || "");
  await prisma.socialPost.updateMany({
    where: { id, organizationId: org.id },
    data: { status: "PUBLISHED", publishedAt: new Date() },
  });
  await prisma.auditLog.create({
    data: { organizationId: org.id, action: "social.approved_publish", detail: id },
  });
  revalidatePath("/marketing");
}

export async function approveReplyAction(formData: FormData): Promise<void> {
  const { org } = await requireOnboarded();
  const id = String(formData.get("id") || "");
  const message = await prisma.message.findFirst({ where: { id, organizationId: org.id } });
  if (!message?.draftReply) return;

  await prisma.message.update({
    where: { id },
    data: { status: "replied" },
  });

  await prisma.message.create({
    data: {
      organizationId: org.id,
      customerId: message.customerId,
      channel: message.channel,
      direction: "outbound",
      fromLabel: org.name,
      subject: message.subject ? `Re: ${message.subject}` : null,
      body: message.draftReply,
      intent: message.intent,
      status: "sent",
      threadKey: message.threadKey,
    },
  });

  await prisma.auditLog.create({
    data: { organizationId: org.id, action: "message.approved_send", detail: id },
  });

  revalidatePath("/inbox");
}

export async function generateMarketingAction() {
  const { org } = await requireOnboarded();
  const result = await runAgent({
    organizationId: org.id,
    agent: "marketing",
    prompt: `Create a festival-aware CCTV campaign for ${org.businessProfile?.city || "Bengaluru"} this week including Instagram caption, flyer offer, and hashtags.`,
    businessName: org.businessProfile?.legalName || org.name,
  });

  const campaign = await prisma.campaign.create({
    data: {
      organizationId: org.id,
      title: "AI campaign draft",
      occasion: "This week",
      brief: result.text.slice(0, 500),
      status: "DRAFT",
      platforms: JSON.stringify(["instagram", "facebook", "whatsapp"]),
    },
  });

  await prisma.socialPost.create({
    data: {
      organizationId: org.id,
      campaignId: campaign.id,
      platform: "instagram",
      caption: result.text.slice(0, 600),
      visualBrief: "Control-room dawn aesthetic with amber accent and clear offer text overlay",
      hashtags: JSON.stringify(["#CCTV", "#Bengaluru", "#Opsora"]),
      status: "PENDING_APPROVAL",
    },
  });

  revalidatePath("/marketing");
  return result;
}

export async function discoverLeadsAction() {
  const { org } = await requireOnboarded();
  const result = await runAgent({
    organizationId: org.id,
    agent: "lead_generation",
    prompt: "Find 5 new CCTV prospects in Bengaluru across apartments, shops and warehouses. Include fit reasons.",
    businessName: org.businessProfile?.legalName || org.name,
  });

  const samples = [
    { companyName: "Cedar Heights Association", category: "apartment", city: "Sarjapur", score: 83 },
    { companyName: "NightOwl Convenience", category: "shop", city: "BTM", score: 74 },
    { companyName: "Delta Cold Storage", category: "warehouse", city: "Hosur Road", score: 86 },
  ];

  for (const s of samples) {
    await prisma.lead.create({
      data: {
        organizationId: org.id,
        ...s,
        status: "NEW",
        source: "ai_discovery",
        fitReason: "Matched from AI discovery run",
        outreachDraft: `Hi, this is ${org.name}. We help Bengaluru businesses with reliable CCTV. Open to a free site inspection?`,
      },
    });
  }

  revalidatePath("/leads");
  return result;
}

export async function draftInboxReplyAction(formData: FormData): Promise<void> {
  const { org } = await requireOnboarded();
  const id = String(formData.get("id") || "");
  const message = await prisma.message.findFirst({ where: { id, organizationId: org.id } });
  if (!message) return;

  const result = await runAgent({
    organizationId: org.id,
    agent: "email",
    prompt: `Draft a professional reply for this ${message.channel} message.\nFrom: ${message.fromLabel}\nSubject: ${message.subject || "(none)"}\nBody: ${message.body}`,
    businessName: org.businessProfile?.legalName || org.name,
  });

  await prisma.message.update({
    where: { id },
    data: { draftReply: result.text, status: "needs_reply" },
  });

  revalidatePath("/inbox");
}
