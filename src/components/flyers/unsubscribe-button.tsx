"use client";

import { useState, useTransition } from "react";
import { unsubscribeAction } from "@/lib/actions/email-actions";

export function UnsubscribeButton({ token, business }: { token: string; business: string }) {
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();
  if (done)
    return (
      <p className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
        You are unsubscribed. {business} will not email you again.
      </p>
    );
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        start(async () => {
          const r = await unsubscribeAction(token);
          if (r.ok) setDone(true);
        })
      }
      className="w-full rounded-lg bg-neutral-900 px-4 py-3 text-sm font-medium text-white disabled:opacity-60"
    >
      {pending ? "One moment…" : "Yes, unsubscribe me"}
    </button>
  );
}
