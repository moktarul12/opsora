import { getIntegrationConfig } from "@/lib/integrations/config";
import type { IntegrationProvider } from "@/lib/integrations/types";

/** Build the real provider authorize URL when env credentials exist. */
export function buildOAuthAuthorizeUrl(
  provider: IntegrationProvider,
  state: string
): { ok: true; url: string } | { ok: false; reason: string; missingEnv: string[] } {
  const config = getIntegrationConfig(provider);
  if (!config.oauthReady) {
    return {
      ok: false,
      reason: `${config.label} live OAuth is not configured.`,
      missingEnv: config.missingEnv,
    };
  }

  if (provider === "facebook" || provider === "instagram") {
    const appId = process.env.FACEBOOK_APP_ID!;
    const redirect = process.env.FACEBOOK_REDIRECT_URI!;
    const scopes = [
      "pages_show_list",
      "pages_manage_posts",
      "pages_read_engagement",
      "pages_manage_metadata",
      "business_management",
    ];
    if (provider === "instagram") {
      scopes.push("instagram_basic", "instagram_content_publish", "pages_read_user_content");
    }
    const url = new URL("https://www.facebook.com/v21.0/dialog/oauth");
    url.searchParams.set("client_id", appId);
    url.searchParams.set("redirect_uri", redirect);
    url.searchParams.set("state", state);
    url.searchParams.set("response_type", "code");
    url.searchParams.set("scope", scopes.join(","));
    return { ok: true, url: url.toString() };
  }

  if (provider === "linkedin") {
    const clientId = process.env.LINKEDIN_CLIENT_ID!;
    const redirect = process.env.LINKEDIN_REDIRECT_URI!;
    const url = new URL("https://www.linkedin.com/oauth/v2/authorization");
    url.searchParams.set("response_type", "code");
    url.searchParams.set("client_id", clientId);
    url.searchParams.set("redirect_uri", redirect);
    url.searchParams.set("state", state);
    url.searchParams.set("scope", "openid profile w_organization_social r_organization_social");
    return { ok: true, url: url.toString() };
  }

  return { ok: false, reason: "Unsupported provider", missingEnv: [] };
}

export function describePublishReality(mode: "demo" | "live") {
  if (mode === "live") {
    return "Publish calls the provider Graph API with the stored Page token.";
  }
  return "Publish is simulated in Opsora only — nothing is sent to Facebook, LinkedIn, or Instagram.";
}
