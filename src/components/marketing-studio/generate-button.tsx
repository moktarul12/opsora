"use client";

import { useTransition } from "react";
import { generateMarketingAction } from "@/lib/actions/app-actions";
import { Button } from "@/components/ui/button";

export function GenerateCampaignButton() {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      disabled={pending}
      onClick={() => startTransition(async () => { await generateMarketingAction(); })}
    >
      {pending ? "Generating…" : "Generate campaign"}
    </Button>
  );
}
