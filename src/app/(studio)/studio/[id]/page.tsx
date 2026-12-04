import { notFound } from "next/navigation";
import { requireOnboarded } from "@/lib/session";
import { prisma } from "@/lib/db";
import { FlyerEditor } from "@/components/flyers/editor/flyer-editor";
import { loadFlyerSpec } from "@/lib/flyers/image";
import { parseConnectionMode } from "@/lib/integrations/types";
import type { EditorTab } from "@/components/flyers/editor/inspector";

const TABS: EditorTab[] = ["design", "content", "business", "promote"];

export default async function FlyerEditorPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const { id } = await params;
  const { tab } = await searchParams;
  const { org } = await requireOnboarded();

  const loaded = await loadFlyerSpec(org.id, id);
  if (!loaded) notFound();

  const [integrations, emailAccount] = await Promise.all([
    prisma.integration.findMany({ where: { organizationId: org.id, provider: { in: ["facebook", "instagram", "linkedin"] } } }),
    prisma.emailAccount.findUnique({ where: { organizationId: org.id } }),
  ]);
  const mode = (p: string) => {
    const row = integrations.find((i) => i.provider === p);
    return parseConnectionMode(row?.metadata, row?.status || "DISCONNECTED");
  };

  return (
    <FlyerEditor
      flyerId={loaded.flyer.id}
      initialTitle={loaded.flyer.title}
      initialSpec={loaded.spec}
      initialTab={TABS.includes(tab as EditorTab) ? (tab as EditorTab) : "design"}
      brandAccent={org.businessProfile?.brandPrimary ?? null}
      social={{ facebook: mode("facebook"), instagram: mode("instagram"), linkedin: mode("linkedin") }}
      email={{ connected: emailAccount?.status === "CONNECTED", fromEmail: emailAccount?.fromEmail }}
    />
  );
}
