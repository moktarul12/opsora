import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { loadFlyerSpec, flyerToPng } from "@/lib/flyers/image";
import { renderFlyerSvg } from "@/lib/flyers/render";

export const runtime = "nodejs";

export async function GET(req: NextRequest, ctx: { params: Promise<{ id: string; kind: string }> }) {
  const session = await auth();
  if (!session?.user?.organizationId) return new NextResponse("Unauthorized", { status: 401 });

  const { id, kind } = await ctx.params;
  if (kind !== "png" && kind !== "svg") return new NextResponse("Not found", { status: 404 });

  const loaded = await loadFlyerSpec(session.user.organizationId, id);
  if (!loaded) return new NextResponse("Not found", { status: 404 });

  const url = new URL(req.url);
  const download = url.searchParams.get("download") === "1";
  const safeName = loaded.flyer.title.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").toLowerCase() || "flyer";
  const disposition = download ? `attachment; filename="${safeName}.${kind}"` : "inline";

  if (kind === "svg") {
    return new NextResponse(renderFlyerSvg(loaded.spec), {
      headers: { "Content-Type": "image/svg+xml; charset=utf-8", "Content-Disposition": disposition, "Cache-Control": "private, no-store" },
    });
  }

  const w = Number(url.searchParams.get("w")) || undefined;
  const png = await flyerToPng(loaded.spec, w);
  return new NextResponse(new Uint8Array(png), {
    headers: { "Content-Type": "image/png", "Content-Disposition": disposition, "Cache-Control": "private, no-store" },
  });
}
