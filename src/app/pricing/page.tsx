import Link from "next/link";
import { PLANS } from "@/lib/plans";
import { Button } from "@/components/ui/button";

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-[var(--ink)] text-[var(--fog)]">
      <div className="pointer-events-none fixed inset-0 opsora-glow opacity-60" />
      <header className="relative mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <Link href="/" className="font-display text-2xl">
          Opsora
        </Link>
        <Link href="/signup">
          <Button size="sm">Start free</Button>
        </Link>
      </header>
      <main className="relative mx-auto max-w-6xl px-6 py-12">
        <h1 className="font-display text-4xl sm:text-5xl">Simple plans for growing service businesses</h1>
        <p className="mt-4 max-w-2xl text-white/65">
          Free plan includes the daily planner, CRM, and content drafts. Connect your own LLM
          keys in Settings. Paid plans unlock deeper lead discovery and automation.
        </p>
        <div className="mt-12 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
          {PLANS.map((plan) => (
            <div
              key={plan.id}
              className={`panel flex flex-col rounded-xl p-6 ${"highlighted" in plan && plan.highlighted ? "ring-1 ring-[var(--signal)]/60" : ""}`}
            >
              <div className="text-sm uppercase tracking-wider text-[var(--steel)]">{plan.name}</div>
              <div className="mt-3 font-display text-4xl">
                {plan.priceInr === 0 ? "Free" : `₹${plan.priceInr.toLocaleString("en-IN")}`}
                {plan.priceInr > 0 && <span className="text-base text-white/50"> /mo</span>}
              </div>
              <p className="mt-2 text-sm text-white/60">{plan.tagline}</p>
              <ul className="mt-6 flex-1 space-y-2 text-sm text-white/75">
                {plan.features.map((f) => (
                  <li key={f} className="border-b border-white/5 pb-2">
                    {f}
                  </li>
                ))}
              </ul>
              <Link href="/signup" className="mt-6">
                <Button className="w-full" variant={"highlighted" in plan && plan.highlighted ? "primary" : "secondary"}>
                  {plan.cta}
                </Button>
              </Link>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
