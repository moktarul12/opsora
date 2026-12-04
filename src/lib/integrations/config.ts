import type { IntegrationConfig, IntegrationProvider } from "@/lib/integrations/types";

function missing(keys: string[]) {
  return keys.filter((k) => !process.env[k]?.trim());
}

export function getIntegrationConfig(provider: IntegrationProvider): IntegrationConfig {
  switch (provider) {
    case "facebook": {
      const required = ["FACEBOOK_APP_ID", "FACEBOOK_APP_SECRET", "FACEBOOK_REDIRECT_URI"];
      const miss = missing(required);
      return {
        provider,
        label: "Facebook Pages",
        oauthReady: miss.length === 0,
        missingEnv: miss,
        docsUrl: "https://developers.facebook.com/docs/facebook-login/guides/advanced/manual-flow",
        reviewNote:
          "Meta App Review is required before customer Pages can connect. Pilot with your own team Pages in Development mode.",
        capabilities: ["list_pages", "publish_post", "schedule_post", "read_comments", "page_insights"],
      };
    }
    case "instagram": {
      const required = ["FACEBOOK_APP_ID", "FACEBOOK_APP_SECRET", "FACEBOOK_REDIRECT_URI"];
      const miss = missing(required);
      return {
        provider,
        label: "Instagram Business",
        oauthReady: miss.length === 0,
        missingEnv: miss,
        docsUrl: "https://developers.facebook.com/docs/instagram-api/getting-started",
        reviewNote:
          "Instagram publishing uses Meta Graph via a linked Facebook Page + Instagram Professional account. Same App Review gate.",
        capabilities: ["publish_post", "schedule_post", "read_comments"],
      };
    }
    case "linkedin": {
      const required = ["LINKEDIN_CLIENT_ID", "LINKEDIN_CLIENT_SECRET", "LINKEDIN_REDIRECT_URI"];
      const miss = missing(required);
      return {
        provider,
        label: "LinkedIn Company Pages",
        oauthReady: miss.length === 0,
        missingEnv: miss,
        docsUrl: "https://learn.microsoft.com/en-us/linkedin/marketing/community-management/organizations",
        reviewNote:
          "LinkedIn Community Management / Marketing Developer products need partner approval before third-party company posting.",
        capabilities: ["list_pages", "publish_post", "schedule_post"],
      };
    }
    default:
      return {
        provider,
        label: provider,
        oauthReady: false,
        missingEnv: [],
        docsUrl: "#",
        reviewNote: "Not configured for live OAuth yet.",
        capabilities: [],
      };
  }
}

export function getSocialIntegrationConfigs() {
  return [
    getIntegrationConfig("facebook"),
    getIntegrationConfig("instagram"),
    getIntegrationConfig("linkedin"),
  ];
}
