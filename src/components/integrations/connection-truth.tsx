import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { ConnectionMode } from "@/lib/integrations/types";
import type { IntegrationConfig } from "@/lib/integrations/types";

export function ConnectionTruthBanner({
  mode,
  config,
  liveHref,
}: {
  mode: ConnectionMode;
  config: IntegrationConfig;
  liveHref?: string;
}) {
  if (mode === "live") {
    return (
      <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-100">
        <strong>Live connection.</strong> Tokens are stored for {config.label}. Publishing hits the
        real provider API. {config.reviewNote}
      </div>
    );
  }

  if (mode === "demo") {
    return (
      <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-sm text-amber-50">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="signal">Demo simulation</Badge>
          <strong>Not a real {config.label} login.</strong>
        </div>
        <p className="mt-2 text-amber-50/80">
          Opsora only stored a local “connected” flag and fake Pages. Nothing was sent to Meta or
          LinkedIn. Approving a post updates your Opsora database only.
        </p>
        <p className="mt-2 text-xs text-amber-100/70">{config.reviewNote}</p>
        {config.oauthReady && liveHref ? (
          <p className="mt-3">
            <Link href={liveHref} className="text-[var(--signal)] underline">
              Start real OAuth →
            </Link>
          </p>
        ) : (
          <p className="mt-3 text-xs text-amber-100/60">
            To enable live OAuth, add {config.missingEnv.join(", ") || "provider credentials"} to{" "}
            <code className="text-amber-50">.env</code> and restart.
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white/70">
      <strong className="text-white">Disconnected.</strong> Choose <em>Try demo workspace</em> to
      explore the product, or connect live once app credentials + review are ready.
    </div>
  );
}

export function ConnectionActions({
  mode,
  config,
  demoAction,
  disconnectAction,
  liveStartPath,
}: {
  mode: ConnectionMode;
  config: IntegrationConfig;
  demoAction: (formData: FormData) => Promise<void>;
  disconnectAction: (formData: FormData) => Promise<void>;
  liveStartPath: string;
}) {
  if (mode === "disconnected") {
    return (
      <div className="flex flex-wrap gap-3">
        <form action={demoAction}>
          <Button type="submit" variant="secondary" size="lg">
            Try demo workspace
          </Button>
        </form>
        {config.oauthReady ? (
          <a href={liveStartPath}>
            <Button type="button" size="lg">
              Connect real {config.label}
            </Button>
          </a>
        ) : (
          <Button type="button" size="lg" disabled title={`Missing ${config.missingEnv.join(", ")}`}>
            Connect real {config.label} (needs env)
          </Button>
        )}
      </div>
    );
  }

  return (
    <form action={disconnectAction}>
      <Button type="submit" variant="ghost" size="sm">
        Disconnect {mode === "demo" ? "demo" : "live"} connection
      </Button>
    </form>
  );
}
