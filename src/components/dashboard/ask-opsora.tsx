"use client";

import { useState, useTransition } from "react";
import { Sparkles } from "lucide-react";
import { askManagerAction } from "@/lib/actions/app-actions";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useIntelligence } from "@/components/intelligence/intelligence-provider";

const CHIPS = [
  "What should I do today to generate more CCTV revenue?",
  "Prepare AMC follow-ups for this week",
  "Plan a Facebook + LinkedIn campaign for apartments",
];

export function AskOpsora({ defaultPrompt }: { defaultPrompt?: string }) {
  const { openIntelligence } = useIntelligence();
  const [prompt, setPrompt] = useState(
    defaultPrompt || "What should I do today to generate more CCTV installation revenue?"
  );
  const [result, setResult] = useState<{
    text: string;
    mode: string;
    provider?: string | null;
  } | null>(null);
  const [pending, startTransition] = useTransition();

  function run(next?: string) {
    const value = (next ?? prompt).trim();
    if (!value) return;
    setPrompt(value);
    const fd = new FormData();
    fd.set("agent", "business_manager");
    fd.set("prompt", value);
    startTransition(async () => {
      const res = await askManagerAction(fd);
      if (res && "text" in res) {
        setResult({ text: res.text, mode: res.mode, provider: res.provider });
      }
    });
  }

  return (
    <div className="panel relative overflow-hidden rounded-2xl p-5 sm:p-6">
      <div className="pointer-events-none absolute -right-8 -top-10 h-36 w-36 rounded-full bg-[var(--signal)]/10 blur-3xl" />
      <div className="relative flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-[var(--signal)]">
            <Sparkles size={16} />
            <span className="text-xs uppercase tracking-[0.2em]">Business Manager</span>
          </div>
          <h2 className="mt-2 font-display text-2xl tracking-tight">Ask Opsora</h2>
          <p className="mt-1 text-sm text-white/55">
            Daily plan, outreach, campaigns — drafts only until you approve.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {result && (
            <Badge tone={result.mode === "live" ? "success" : "steel"}>
              {result.mode === "live" ? `Live · ${result.provider}` : "Demo AI"}
            </Badge>
          )}
          <Button type="button" size="sm" variant="secondary" onClick={() => openIntelligence()}>
            Full intelligence ⌘K
          </Button>
        </div>
      </div>

      <div className="relative mt-4 flex flex-wrap gap-2">
        {CHIPS.map((chip) => (
          <button
            key={chip}
            type="button"
            onClick={() => run(chip)}
            className="rounded-full border border-white/10 bg-black/20 px-3 py-1.5 text-xs text-white/65 transition hover:border-[var(--signal)]/40 hover:text-[var(--signal)]"
          >
            {chip}
          </button>
        ))}
      </div>

      <div className="relative mt-4 space-y-3">
        <Textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={4} />
        <Button type="button" onClick={() => run()} disabled={pending}>
          {pending ? "Thinking…" : "Get today’s plan"}
        </Button>
      </div>

      {result && (
        <div className="reveal mt-4 whitespace-pre-wrap rounded-xl border border-white/8 bg-black/25 p-4 text-sm leading-relaxed text-white/80">
          {result.text}
        </div>
      )}
    </div>
  );
}
