import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { redirect } from "next/navigation";

export async function requireSession() {
  const session = await auth();
  if (!session?.user?.organizationId) redirect("/login");
  return session;
}

export async function requireOrg() {
  const session = await requireSession();
  const org = await prisma.organization.findUnique({
    where: { id: session.user.organizationId },
    include: {
      businessProfile: true,
      llmCredentials: true,
      integrations: true,
      agentPrefs: true,
    },
  });
  if (!org) redirect("/login");
  return { session, org };
}

export async function requireOnboarded() {
  const { session, org } = await requireOrg();
  if (!org.onboardingDone) redirect("/onboarding");
  return { session, org };
}
