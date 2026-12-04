"use server";

import { prisma } from "@/lib/db";
import { requireOrg } from "@/lib/session";
import { encryptSecret, hintKey } from "@/lib/crypto";
import { revalidatePath } from "next/cache";
import type { Plan } from "@prisma/client";

export async function saveLlmKeyAction(formData: FormData): Promise<void> {
  const { org } = await requireOrg();
  const provider = String(formData.get("provider") || "");
  const apiKey = String(formData.get("apiKey") || "").trim();
  const makeDefault = formData.get("makeDefault") === "on";

  if (!provider || !apiKey) return;

  if (makeDefault) {
    await prisma.llmCredential.updateMany({
      where: { organizationId: org.id },
      data: { isDefault: false },
    });
  }

  await prisma.llmCredential.upsert({
    where: { organizationId_provider: { organizationId: org.id, provider } },
    create: {
      organizationId: org.id,
      provider,
      encryptedKey: encryptSecret(apiKey),
      keyHint: hintKey(apiKey),
      isDefault: makeDefault || org.llmCredentials.length === 0,
    },
    update: {
      encryptedKey: encryptSecret(apiKey),
      keyHint: hintKey(apiKey),
      isDefault: makeDefault || undefined,
      connectedAt: new Date(),
    },
  });

  if (makeDefault) {
    await prisma.organization.update({
      where: { id: org.id },
      data: { defaultLlmProvider: provider },
    });
  }

  await prisma.auditLog.create({
    data: {
      organizationId: org.id,
      action: "llm.connected",
      detail: provider,
    },
  });

  revalidatePath("/settings");
  revalidatePath("/studio");
}

export async function disconnectLlmAction(formData: FormData): Promise<void> {
  const { org } = await requireOrg();
  const provider = String(formData.get("provider") || "");
  await prisma.llmCredential.deleteMany({
    where: { organizationId: org.id, provider },
  });
  revalidatePath("/settings");
  revalidatePath("/studio");
}

export async function toggleIntegrationAction(formData: FormData): Promise<void> {
  const { org } = await requireOrg();
  const provider = String(formData.get("provider") || "");
  const existing = await prisma.integration.findUnique({
    where: { organizationId_provider: { organizationId: org.id, provider } },
  });

  const nextStatus = existing?.status === "CONNECTED" ? "DISCONNECTED" : "CONNECTED";

  await prisma.integration.upsert({
    where: { organizationId_provider: { organizationId: org.id, provider } },
    create: {
      organizationId: org.id,
      provider,
      status: "CONNECTED",
      accountLabel: `Demo ${provider}`,
      connectedAt: new Date(),
    },
    update: {
      status: nextStatus,
      connectedAt: nextStatus === "CONNECTED" ? new Date() : null,
      accountLabel: nextStatus === "CONNECTED" ? `Demo ${provider}` : null,
    },
  });

  revalidatePath("/settings");
  revalidatePath("/studio");
}

export async function saveSafetyAction(formData: FormData): Promise<void> {
  const { org } = await requireOrg();
  await prisma.organization.update({
    where: { id: org.id },
    data: {
      requireApproval: formData.get("requireApproval") === "on",
      emergencyStop: formData.get("emergencyStop") === "on",
    },
  });
  revalidatePath("/settings");
  revalidatePath("/studio");
}

export async function saveAgentPrefAction(formData: FormData): Promise<void> {
  const { org } = await requireOrg();
  const agentKey = String(formData.get("agentKey") || "");
  const provider = String(formData.get("provider") || "") || null;
  const model = String(formData.get("model") || "") || null;

  await prisma.agentPreference.upsert({
    where: { organizationId_agentKey: { organizationId: org.id, agentKey } },
    create: { organizationId: org.id, agentKey, provider, model },
    update: { provider, model },
  });

  revalidatePath("/settings");
  revalidatePath("/studio");
}

export async function upgradePlanAction(formData: FormData): Promise<void> {
  const { org } = await requireOrg();
  const plan = String(formData.get("plan") || "FREE") as Plan;
  const allowed: Plan[] = ["FREE", "STARTER", "GROWTH", "BUSINESS_PRO"];
  if (!allowed.includes(plan)) return;

  await prisma.organization.update({
    where: { id: org.id },
    data: { plan },
  });

  await prisma.auditLog.create({
    data: {
      organizationId: org.id,
      action: "plan.updated",
      detail: `Stub upgrade to ${plan} (Razorpay wiring pending)`,
    },
  });

  revalidatePath("/plans");
  revalidatePath("/settings");
  revalidatePath("/dashboard");
}

export async function updateProfileAction(formData: FormData): Promise<void> {
  const { org } = await requireOrg();
  const legalName = String(formData.get("legalName") || "").trim();
  const tagline = String(formData.get("tagline") || "").trim();
  const description = String(formData.get("description") || "").trim();
  const phone = String(formData.get("phone") || "").trim();
  const email = String(formData.get("email") || "").trim();
  const website = String(formData.get("website") || "").trim();
  const address = String(formData.get("address") || "").trim();
  const hours = String(formData.get("hours") || "").trim();
  const brandPrimary = String(formData.get("brandPrimary") || "#C4A35A");
  const brandSecondary = String(formData.get("brandSecondary") || "#0B1C24");
  const brandAccent = String(formData.get("brandAccent") || "#5B8FA8");

  await prisma.businessProfile.upsert({
    where: { organizationId: org.id },
    create: {
      organizationId: org.id,
      legalName,
      tagline,
      description,
      phone,
      email,
      website,
      address,
      hours,
      brandPrimary,
      brandSecondary,
      brandAccent,
    },
    update: {
      legalName,
      tagline,
      description,
      phone,
      email,
      website,
      address,
      hours,
      brandPrimary,
      brandSecondary,
      brandAccent,
    },
  });

  if (legalName) {
    await prisma.organization.update({
      where: { id: org.id },
      data: { name: legalName },
    });
  }

  revalidatePath("/settings");
  revalidatePath("/studio");
}
