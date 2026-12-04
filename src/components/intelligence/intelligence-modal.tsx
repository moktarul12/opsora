"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  Sparkles,
  Radar,
  Megaphone,
  Inbox,
  Share2,
  BriefcaseBusiness,
  Globe2,
  ArrowRight,
} from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { askManagerAction } from "@/lib/actions/app-actions";
import { cn } from "@/lib/utils";

const QUICK_ROUTES = [
  { href: "/leads", label: "Find leads", icon: Radar, prompt: null },
  { href: "/facebook", label: "Facebook studio", icon: Globe2, prompt: null },
  { href: "/linkedin", label: "LinkedIn forge", icon: BriefcaseBusiness, prompt: null },
  { href: "/social", label: "Social HQ", icon: Share2, prompt: null },
  { href: "/inbox", label: "Unified inbox", icon: Inbox, prompt: null },
  { href: "/marketing", label: "Marketing studio", icon: Megaphone, prompt: null },
];

function contextualPrompts(pathname: string) {
  if (pathname.startsWith("/facebook")) {
    return [
      "Draft a Facebook post for free CCTV site inspection this week",
      "Suggest 5 hashtags for Bengaluru apartment security",
      "Write Page About text for my CCTV business",
    ];
  }
  if (pathname.startsWith("/linkedin")) {
    return [
      "Create a LinkedIn carousel outline for warehouse camera blind spots",
      "Write a B2B thought-leadership post for facility managers",
      "Rewrite my offer for LinkedIn company page tone",
    ];
  }
  if (pathname.startsWith("/leads")) {
    return [
      "Which lead categories should I prioritize in Bengaluru this week?",
      "Draft outreach for apartment associations in Whitefield",
      "Score what makes a high-fit CCTV warehouse lead",
    ];
  }
  if (pathname.startsWith("/inbox")) {
    return [
      "Draft a reply to a 16-camera quotation enquiry",
      "How should I triage complaint vs sales emails?",
    ];
  }
  return [
    "What should I do today to generate more CCTV revenue?",
    "Prepare follow-ups for AMC renewals due this week",
    "Plan a festival campaign for Facebook and LinkedIn",
    "Summarize my pipeline and next best actions",
  ];
}

export function IntelligenceModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const prompts = useMemo(() => contextualPrompts(pathname), [pathname]);
  const [prompt, setPrompt] = useState(prompts[0] || "");
  const [result, setResult] = useState<{ text: string; mode: string; provider?: string | null } | null>(
    null
  );
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (open) {
      setPrompt(prompts[0] || "");
      setResult(null);
    }
  }, [open, prompts]);

  function ask(nextPrompt?: string) {
    const value = (nextPrompt ?? prompt).trim();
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
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title="Opsora Intelligence"
      description="Ask your AI Business Manager. Answers adapt to the page you’re on."
      footer={
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-white/45">
          <span>
            <kbd className="rounded border border-white/15 px-1.5 py-0.5">⌘</kbd>
            {" / "}
            <kbd className="rounded border border-white/15 px-1.5 py-0.5">Ctrl</kbd>
            {" + "}
            <kbd className="rounded border border-white/15 px-1.5 py-0.5">K</kbd>
            {" to open anytime"}
          </span>
          <span>Drafts only — publishing still needs your approval</span>
        </div>
      }
    >
      <div className="space-y-5">
        <div className="flex flex-wrap gap-2">
          {prompts.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => ask(p)}
              className={cn(
                "rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-left text-xs text-white/70 transition hover:border-[var(--signal)]/40 hover:text-[var(--signal)]",
                prompt === p && "border-[var(--signal)]/50 text-[var(--signal)]"
              )}
            >
              {p}
            </button>
          ))}
        </div>

        <div className="rounded-2xl border border-white/10 bg-black/25 p-3">
          <Textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            rows={4}
            placeholder="Ask Opsora…"
            className="border-0 bg-transparent focus:ring-0"
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                e.preventDefault();
                ask();
              }
            }}
          />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs text-white/40">
              <Sparkles size={14} className="text-[var(--signal)]" />
              Context: {pathname}
            </div>
            <Button type="button" onClick={() => ask()} disabled={pending}>
              {pending ? "Thinking…" : "Ask Opsora"}
            </Button>
          </div>
        </div>

        {result && (
          <div className="reveal rounded-2xl border border-[var(--signal)]/25 bg-[var(--signal)]/[0.06] p-4">
            <div className="mb-2 flex items-center gap-2">
              <Badge tone={result.mode === "live" ? "success" : "steel"}>
                {result.mode === "live" ? `Live · ${result.provider}` : "Demo AI"}
              </Badge>
            </div>
            <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-white/85">
              {result.text}
            </pre>
          </div>
        )}

        <div>
          <p className="mb-2 text-xs uppercase tracking-[0.18em] text-[var(--muted)]">Jump</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {QUICK_ROUTES.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.href}
                  type="button"
                  onClick={() => {
                    onClose();
                    router.push(item.href);
                  }}
                  className="flex items-center justify-between rounded-xl border border-white/8 bg-white/[0.02] px-3 py-3 text-left text-sm transition hover:border-white/20 hover:bg-white/[0.04]"
                >
                  <span className="flex items-center gap-2">
                    <Icon size={16} className="text-[var(--steel)]" />
                    {item.label}
                  </span>
                  <ArrowRight size={14} className="text-white/35" />
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </Modal>
  );
}
