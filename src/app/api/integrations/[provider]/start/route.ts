import { NextRequest, NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { auth } from "@/lib/auth";
import { buildOAuthAuthorizeUrl } from "@/lib/integrations/oauth";
import type { IntegrationProvider } from "@/lib/integrations/types";

const ALLOWED: IntegrationProvider[] = ["facebook", "instagram", "linkedin"];

export async function GET(
  req: NextRequest,
  ctx: { params: Promise<{ provider: string }> }
) {
  const session = await auth();
  if (!session?.user?.organizationId) {
    return NextResponse.redirect(new URL("/login", req.url));
  }

  const { provider: raw } = await ctx.params;
  const provider = raw as IntegrationProvider;
  if (!ALLOWED.includes(provider)) {
    return NextResponse.json({ error: "Unsupported provider" }, { status: 400 });
  }

  const state = randomBytes(16).toString("hex");
  const result = buildOAuthAuthorizeUrl(provider, state);
  if (!result.ok) {
    return NextResponse.json(
      {
        error: result.reason,
        missingEnv: result.missingEnv,
        hint: "Demo connect still works in the product UI. Live OAuth needs Meta/LinkedIn app credentials + review.",
      },
      { status: 501 }
    );
  }

  const res = NextResponse.redirect(result.url);
  res.cookies.set(`oauth_state_${provider}`, state, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 600,
  });
  res.cookies.set(`oauth_org_${provider}`, session.user.organizationId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 600,
  });
  return res;
}
