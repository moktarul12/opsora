"use client";

import { useState } from "react";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { IntegrationConfig } from "@/lib/integrations/types";

export function ConnectModalTrigger({
  config,
  demoAction,
  liveStartPath,
  label = "Connect",
}: {
  config: IntegrationConfig;
  demoAction: (formData: FormData) => Promise<void>;
  liveStartPath: string;
  label?: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button type="button" size="lg" onClick={() => setOpen(true)}>
        {label}
      </Button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={`Connect ${config.label}`}
        description="Choose how you want to work today."
        size="md"
      >
        <div className="space-y-4">
          <button
            type="button"
            className="w-full rounded-2xl border border-[var(--signal)]/35 bg-[var(--signal)]/10 p-4 text-left transition hover:bg-[var(--signal)]/15"
            onClick={() => {
              const fd = new FormData();
              void demoAction(fd);
            }}
          >
            <div className="flex items-center gap-2">
              <Badge tone="signal">Recommended for pilot</Badge>
            </div>
            <div className="mt-2 font-display text-xl">Try demo workspace</div>
            <p className="mt-2 text-sm text-white/65">
              Instant fake Pages / company orgs. Explore calendars, approvals, and AI drafts with
              zero platform risk. Nothing leaves Opsora.
            </p>
          </button>

          <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
            <div className="flex items-center gap-2">
              <Badge tone={config.oauthReady ? "success" : "default"}>
                {config.oauthReady ? "Env ready" : "Needs credentials"}
              </Badge>
            </div>
            <div className="mt-2 font-display text-xl">Connect real {config.label}</div>
            <p className="mt-2 text-sm text-white/65">{config.reviewNote}</p>
            {config.oauthReady ? (
              <a href={liveStartPath} className="mt-4 inline-block">
                <Button type="button">Start real OAuth</Button>
              </a>
            ) : (
              <p className="mt-3 text-xs text-white/45">
                Add {config.missingEnv.join(", ")} to <code>.env</code>, then restart the server.
              </p>
            )}
          </div>
        </div>
      </Modal>
    </>
  );
}
