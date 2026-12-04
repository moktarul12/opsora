import { requireSession } from "@/lib/session";

export const dynamic = "force-dynamic";

/** Immersive workspace: no sidebar, the editor owns the whole window. */
export default async function StudioLayout({ children }: { children: React.ReactNode }) {
  await requireSession();
  return <>{children}</>;
}
