"use client";

import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { fillLinkedInCalendarAction } from "@/lib/actions/linkedin-actions";

export function LinkedInCreativeButtons({ disabled }: { disabled?: boolean }) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      type="button"
      variant="secondary"
      disabled={disabled || pending}
      onClick={() => startTransition(async () => { await fillLinkedInCalendarAction(); })}
    >
      {pending ? "Building 28-day runway…" : "Fill 28-day B2B calendar"}
    </Button>
  );
}
