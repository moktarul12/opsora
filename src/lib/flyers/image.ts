import sharp from "sharp";
import { prisma } from "@/lib/db";
import { renderFlyerSvg } from "@/lib/flyers/render";
import { parseSpec } from "@/lib/flyers/server";
import { FORMATS, type FlyerSpec } from "@/lib/flyers/types";

/** Load a flyer for an org with the brand-kit logo injected (logos live on the profile, not in every flyer). */
export async function loadFlyerSpec(orgId: string, id: string) {
  const flyer = await prisma.flyer.findFirst({ where: { id, organizationId: orgId } });
  if (!flyer) return null;
  const profile = await prisma.businessProfile.findUnique({ where: { organizationId: orgId } });
  const spec = parseSpec(flyer.specJson);
  if (profile?.logoUrl?.startsWith("data:image/")) spec.business.logoDataUrl = profile.logoUrl;
  return { flyer, spec };
}

export async function flyerToPng(spec: FlyerSpec, width?: number) {
  const { w } = FORMATS[spec.format];
  const svg = renderFlyerSvg(spec);
  const target = Math.min(Math.max(width ?? w, 200), 2400);
  return sharp(Buffer.from(svg), { density: 96 })
    .resize({ width: target })
    .png({ compressionLevel: 8 })
    .toBuffer();
}

export async function flyerToJpeg(spec: FlyerSpec, width = 1200) {
  const svg = renderFlyerSvg(spec);
  return sharp(Buffer.from(svg), { density: 96 })
    .resize({ width: Math.min(width, 2000) })
    .flatten({ background: "#ffffff" })
    .jpeg({ quality: 88, mozjpeg: true })
    .toBuffer();
}
