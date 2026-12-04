"use client";

import { useTransition } from "react";
import { discoverLeadsAction } from "@/lib/actions/app-actions";
import { Button } from "@/components/ui/button";

export function DiscoverLeadsButton() {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      disabled={pending}
      onClick={() => startTransition(async () => { await discoverLeadsAction(); })}
    >
      {pending ? "Discovering…" : "Run AI lead discovery"}
    </Button>
  );
}
