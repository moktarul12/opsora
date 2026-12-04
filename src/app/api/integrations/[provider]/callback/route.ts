import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { encryptSecret, hintKey } from "@/lib/crypto";
import type { IntegrationProvider } from "@/lib/integrations/types";

/**
 * OAuth callback scaffold.
 * Exchanges code → token when credentials exist; otherwise returns a clear error.
 * Full Page listing + token persistence is completed once App Review / partner access is approved.
 */
export async function GET(
  req: NextRequest,
  ctx: { params: Promise<{ provider: string }> }
) {
  const { provider: raw } = await ctx.params;
  const provider = raw as IntegrationProvider;
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const err = url.searchParams.get("error");

  const studio =
    provider === "linkedin" ? "/linkedin" : provider === "instagram" ? "/social" : "/facebook";

  if (err) {
    return NextResponse.redirect(new URL(`${studio}?oauth=denied`, req.url));
  }

  const expected = req.cookies.get(`oauth_state_${provider}`)?.value;
  const orgId = req.cookies.get(`oauth_org_${provider}`)?.value;
  if (!code || !state || !expected || state !== expected || !orgId) {
    return NextResponse.redirect(new URL(`${studio}?oauth=invalid_state`, req.url));
  }

  try {
    if (provider === "facebook" || provider === "instagram") {
      const tokenRes = await fetch(
        "https://graph.facebook.com/v21.0/oauth/access_token?" +
          new URLSearchParams({
            client_id: process.env.FACEBOOK_APP_ID || "",
            client_secret: process.env.FACEBOOK_APP_SECRET || "",
            redirect_uri: process.env.FACEBOOK_REDIRECT_URI || "",
            code,
          })
      );
      if (!tokenRes.ok) throw new Error(`Meta token exchange failed (${tokenRes.status})`);
      const tokenJson = (await tokenRes.json()) as { access_token?: string };
      if (!tokenJson.access_token) throw new Error("No access_token from Meta");

      await prisma.integration.upsert({
        where: { organizationId_provider: { organizationId: orgId, provider } },
        create: {
          organizationId: orgId,
          provider,
          status: "CONNECTED",
          accountLabel: "Live Meta account (complete Page picker next)",
          connectedAt: new Date(),
          metadata: JSON.stringify({
            mode: "live",
            tokenHint: hintKey(tokenJson.access_token),
            encryptedUserToken: encryptSecret(tokenJson.access_token),
          }),
        },
        update: {
          status: "CONNECTED",
          accountLabel: "Live Meta account (complete Page picker next)",
          connectedAt: new Date(),
          metadata: JSON.stringify({
            mode: "live",
            tokenHint: hintKey(tokenJson.access_token),
            encryptedUserToken: encryptSecret(tokenJson.access_token),
          }),
        },
      });
    } else if (provider === "linkedin") {
      const body = new URLSearchParams({
        grant_type: "authorization_code",
        code,
        redirect_uri: process.env.LINKEDIN_REDIRECT_URI || "",
        client_id: process.env.LINKEDIN_CLIENT_ID || "",
        client_secret: process.env.LINKEDIN_CLIENT_SECRET || "",
      });
      const tokenRes = await fetch("https://www.linkedin.com/oauth/v2/accessToken", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body,
      });
      if (!tokenRes.ok) throw new Error(`LinkedIn token exchange failed (${tokenRes.status})`);
      const tokenJson = (await tokenRes.json()) as { access_token?: string };
      if (!tokenJson.access_token) throw new Error("No access_token from LinkedIn");

      await prisma.integration.upsert({
        where: { organizationId_provider: { organizationId: orgId, provider: "linkedin" } },
        create: {
          organizationId: orgId,
          provider: "linkedin",
          status: "CONNECTED",
          accountLabel: "Live LinkedIn (select company pages next)",
          connectedAt: new Date(),
          metadata: JSON.stringify({
            mode: "live",
            tokenHint: hintKey(tokenJson.access_token),
            encryptedUserToken: encryptSecret(tokenJson.access_token),
          }),
        },
        update: {
          status: "CONNECTED",
          accountLabel: "Live LinkedIn (select company pages next)",
          connectedAt: new Date(),
          metadata: JSON.stringify({
            mode: "live",
            tokenHint: hintKey(tokenJson.access_token),
            encryptedUserToken: encryptSecret(tokenJson.access_token),
          }),
        },
      });
    }
  } catch (e) {
    console.error("OAuth callback failed", e);
    return NextResponse.redirect(new URL(`${studio}?oauth=exchange_failed`, req.url));
  }

  await prisma.auditLog.create({
    data: {
      organizationId: orgId,
      action: `${provider}.oauth_live_connected`,
      detail: "Live OAuth token stored encrypted — list Pages/orgs next",
    },
  });

  const res = NextResponse.redirect(new URL(`${studio}?oauth=success&mode=live`, req.url));
  res.cookies.delete(`oauth_state_${provider}`);
  res.cookies.delete(`oauth_org_${provider}`);
  return res;
}
