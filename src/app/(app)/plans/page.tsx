import { requireOnboarded } from "@/lib/session";
import { PLANS } from "@/lib/plans";
import { upgradePlanAction } from "@/lib/actions/settings-actions";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default async function PlansPage() {
  const { org } = await requireOnboarded();

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm uppercase tracking-[0.2em] text-[var(--steel)]">Plans</p>
        <h1 className="mt-1 font-display text-4xl">Start free. Scale with revenue.</h1>
        <p className="mt-2 text-white/60">
          Current plan: <strong className="text-[var(--signal)]">{org.plan}</strong>. Checkout is stubbed
          for the pilot — selecting a plan updates your workspace instantly.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {PLANS.map((plan) => {
          const current = org.plan === plan.id;
          return (
            <div
              key={plan.id}
              className={`panel flex flex-col rounded-xl p-5 ${"highlighted" in plan && plan.highlighted ? "ring-1 ring-[var(--signal)]/50" : ""}`}
            >
              <div className="flex items-center justify-between">
                <div className="text-sm text-[var(--muted)]">{plan.name}</div>
                {current && <Badge tone="signal">Current</Badge>}
              </div>
              <div className="mt-2 font-display text-3xl">
                {plan.priceInr === 0 ? "₹0" : `₹${plan.priceInr.toLocaleString("en-IN")}`}
              </div>
              <p className="mt-2 text-xs text-white/55">{plan.tagline}</p>
              <ul className="mt-4 flex-1 space-y-2 text-sm text-white/70">
                {plan.features.map((f) => (
                  <li key={f}>· {f}</li>
                ))}
              </ul>
              <form action={upgradePlanAction} className="mt-5">
                <input type="hidden" name="plan" value={plan.id} />
                <Button type="submit" className="w-full" variant={current ? "secondary" : "primary"} disabled={current}>
                  {current ? "Active" : plan.cta}
                </Button>
              </form>
            </div>
          );
        })}
      </div>
    </div>
  );
}
