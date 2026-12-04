import Link from "next/link";
import { FlyerPreview } from "@/components/flyers/flyer-preview";
import { loadFlyerSpec } from "@/lib/flyers/image";

/** Small linked thumbnail of the flyer attached to a social post. Renders nothing if the flyer was deleted. */
export async function PostFlyerThumb({ orgId, flyerId, size = 76 }: { orgId: string; flyerId?: string | null; size?: number }) {
  if (!flyerId) return null;
  const loaded = await loadFlyerSpec(orgId, flyerId);
  if (!loaded) return null;
  return (
    <Link href={`/studio/${flyerId}`} title={`Flyer: ${loaded.flyer.title}`} className="block shrink-0 overflow-hidden rounded-md border border-white/10 transition hover:border-[var(--signal)]/60">
      <FlyerPreview spec={loaded.spec} box={{ w: size, h: size }} />
    </Link>
  );
}
