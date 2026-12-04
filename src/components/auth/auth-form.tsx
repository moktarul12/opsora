"use client";

import { useState, useTransition } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export function AuthForm({
  action,
  mode,
}: {
  action: (formData: FormData) => Promise<{ error?: string } | void>;
  mode: "login" | "signup";
}) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <form
      className="space-y-4"
      action={(fd) => {
        setError(null);
        startTransition(async () => {
          const res = await action(fd);
          if (res && "error" in res && res.error) setError(res.error);
        });
      }}
    >
      {mode === "signup" && (
        <>
          <div>
            <label className="mb-1 block text-xs text-white/55">Your name</label>
            <Input name="name" required placeholder="Arun Kumar" />
          </div>
          <div>
            <label className="mb-1 block text-xs text-white/55">Business name</label>
            <Input name="businessName" placeholder="SecureVision CCTV Solutions" />
          </div>
        </>
      )}
      <div>
        <label className="mb-1 block text-xs text-white/55">Email</label>
        <Input name="email" type="email" required placeholder="you@business.com" />
      </div>
      <div>
        <label className="mb-1 block text-xs text-white/55">Password</label>
        <Input name="password" type="password" required minLength={6} placeholder="••••••••" />
      </div>
      {error && <p className="text-sm text-red-300">{error}</p>}
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Please wait…" : mode === "signup" ? "Create free account" : "Sign in"}
      </Button>
    </form>
  );
}
