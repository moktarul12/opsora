"use client";

import { useMemo, useState } from "react";
import { ClipboardPaste, Wand2, Check } from "lucide-react";
import { FlyerPreview } from "@/components/flyers/flyer-preview";
import { Button } from "@/components/ui/button";
import { GOALS, specFromInfo, type GoalId } from "@/lib/flyers/copy";
import { parseBusinessInfo } from "@/lib/flyers/parse";
import type { FlyerBusiness } from "@/lib/flyers/types";
import { createFlyerFromGoalAction } from "@/lib/actions/flyer-actions";
import { cn } from "@/lib/utils";

const SAMPLE = `SecureVision Systems
CCTV & security for homes and shops
Call 98450 12345 · hello@securevision.in
14, 2nd Cross, HSR Layout, Bengaluru 560102
Mon–Sat 9am–7pm
Festive offer: 20% off on 4-camera kits
- Free site survey
- 1-year warranty`;

export function StartPanel({
  base,
  brandAccent,
  industry,
}: {
  base: FlyerBusiness;
  brandAccent: string | null;
  industry: string;
}) {
  const [goal, setGoal] = useState<GoalId>("offer");
  const [pasted, setPasted] = useState("");
  const [remember, setRemember] = useState(true);

  const parsed = useMemo(() => (pasted.trim() ? parseBusinessInfo(pasted) : null), [pasted]);
  const spec = useMemo(
    () => specFromInfo({ goal, base, parsed, brandAccent, industry }),
    [goal, base, parsed, brandAccent, industry]
  );

  return (
    <section className="panel rounded-2xl p-5 sm:p-6">
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <form action={createFlyerFromGoalAction} className="min-w-0 space-y-5">
          <input type="hidden" name="goal" value={goal} />
          <input type="hidden" name="remember" value={remember ? "on" : "off"} />

          <div>
            <div className="text-[11px] uppercase tracking-[0.2em] text-[var(--steel)]">1 · What should this flyer do?</div>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {GOALS.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setGoal(g.id)}
                  aria-pressed={goal === g.id}
                  className={cn(
                    "rounded-xl border px-3 py-3 text-left transition",
                    goal === g.id
                      ? "border-[var(--signal)]/60 bg-[var(--signal)]/10"
                      : "border-white/8 bg-white/[0.02] hover:border-white/20"
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-display text-lg text-[var(--signal)]">{g.emoji}</span>
                    {goal === g.id && <Check size={14} className="text-[var(--signal)]" />}
                  </div>
                  <div className="mt-1 text-[13px] font-medium">{g.label}</div>
                  <div className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-white/45">{g.blurb}</div>
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-[11px] uppercase tracking-[0.2em] text-[var(--steel)]">
                2 · Paste your business info <span className="text-white/35 normal-case tracking-normal">(optional)</span>
              </div>
              <button
                type="button"
                onClick={() => setPasted(SAMPLE)}
                className="inline-flex items-center gap-1 text-xs text-white/45 hover:text-[var(--signal)]"
              >
                <ClipboardPaste size={12} /> Try a sample
              </button>
            </div>
            <textarea
              name="pasted"
              value={pasted}
              onChange={(e) => setPasted(e.target.value)}
              rows={6}
              placeholder={"Paste anything: a visiting card, your WhatsApp bio, website footer, or an offer note.\nWe pull out the name, phone, email, address, hours, offer and bullet points."}
              className="mt-2 w-full resize-y rounded-xl border border-white/10 bg-black/30 px-3 py-3 text-sm leading-relaxed outline-none placeholder:text-white/30 focus:border-[var(--signal)]/50"
            />
            <div className="mt-2 flex min-h-[28px] flex-wrap items-center gap-1.5">
              {parsed && parsed.found.length > 0 ? (
                <>
                  <span className="text-xs text-white/45">Found:</span>
                  {parsed.found.map((f) => (
                    <span key={f} className="rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2 py-0.5 text-[11px] text-emerald-200">
                      {f}
                    </span>
                  ))}
                  {parsed.bullets.length > 0 && (
                    <span className="rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2 py-0.5 text-[11px] text-emerald-200">
                      {parsed.bullets.length} bullets
                    </span>
                  )}
                </>
              ) : (
                <span className="text-xs text-white/35">
                  {pasted.trim() ? "Nothing recognised yet. Add a phone, email or address on its own line." : "Skip this to use the details already saved in your business profile."}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/8 pt-4">
            <label className="flex items-center gap-2 text-xs text-white/55">
              <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="accent-[var(--signal)]" />
              Remember these details for every flyer
            </label>
            <Button type="submit" size="lg">
              <Wand2 size={16} /> Design it for me
            </Button>
          </div>
        </form>

        <div className="order-first lg:order-none">
          <div className="text-[11px] uppercase tracking-[0.2em] text-[var(--steel)]">Live preview</div>
          <div className="mt-3 flex justify-center rounded-xl border border-white/8 bg-black/30 p-3">
            <FlyerPreview spec={spec} box={{ w: 300, h: 400 }} className="rounded-md shadow-[0_18px_50px_rgba(0,0,0,0.5)]" />
          </div>
          <p className="mt-2 text-center text-[11px] text-white/40">
            Changes as you pick a goal or paste. Fine-tune everything in the editor.
          </p>
        </div>
      </div>
    </section>
  );
}
