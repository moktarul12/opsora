export type IntegrationProvider = "facebook" | "linkedin" | "instagram" | "gmail" | "outlook";

export type ConnectionMode = "disconnected" | "demo" | "live";

export type ProviderCapability =
  | "list_pages"
  | "publish_post"
  | "schedule_post"
  | "read_comments"
  | "page_insights";

export type IntegrationConfig = {
  provider: IntegrationProvider;
  label: string;
  oauthReady: boolean;
  missingEnv: string[];
  docsUrl: string;
  reviewNote: string;
  capabilities: ProviderCapability[];
};

export function parseConnectionMode(metadata: string | null | undefined, status: string): ConnectionMode {
  if (status !== "CONNECTED") return "disconnected";
  try {
    const meta = JSON.parse(metadata || "{}") as { mode?: string };
    if (meta.mode === "live") return "live";
    return "demo";
  } catch {
    return "demo";
  }
}
