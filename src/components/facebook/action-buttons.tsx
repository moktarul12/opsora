"use client";

import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { fillFacebookCalendarAction } from "@/lib/actions/facebook-actions";

export function FillCalendarButton({ disabled }: { disabled?: boolean }) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      type="button"
      variant="secondary"
      disabled={disabled || pending}
      onClick={() => startTransition(async () => { await fillFacebookCalendarAction(); })}
    >
      {pending ? "Filling 30 days…" : "Fill 30-day content calendar"}
    </Button>
  );
}
