import { requireSession } from "@/lib/session";
import { prisma } from "@/lib/db";
import { AppShell } from "@/components/layout/app-shell";
import { IntelligenceProvider } from "@/components/intelligence/intelligence-provider";
import { planLabel } from "@/lib/plans";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await requireSession();
  const org = await prisma.organization.findUnique({
    where: { id: session.user.organizationId },
  });
  if (!org) redirect("/login");

  return (
    <IntelligenceProvider>
      <AppShell orgName={org.name} plan={planLabel(org.plan)}>
        {children}
      </AppShell>
    </IntelligenceProvider>
  );
}
