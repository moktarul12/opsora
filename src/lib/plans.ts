export type PlanId = "FREE" | "STARTER" | "GROWTH" | "BUSINESS_PRO";

export const PLANS = [
  {
    id: "FREE" as const,
    name: "Free",
    priceInr: 0,
    tagline: "Start growing with your own AI keys",
    features: [
      "AI daily planner",
      "Basic CRM & lead board",
      "Content drafts",
      "1 user seat",
      "Bring-your-own LLM keys",
    ],
    cta: "Start free",
  },
  {
    id: "STARTER" as const,
    name: "Starter",
    priceInr: 999,
    tagline: "For owners ready to publish daily",
    features: [
      "Everything in Free",
      "Social content generation",
      "Email reply drafts",
      "Soft AI usage caps",
      "Festival campaign calendar",
    ],
    cta: "Upgrade",
  },
  {
    id: "GROWTH" as const,
    name: "Growth",
    priceInr: 2999,
    tagline: "Recommended for CCTV installers",
    features: [
      "Everything in Starter",
      "Lead discovery engine",
      "Email campaigns",
      "Marketing automation",
      "Business intelligence",
    ],
    highlighted: true,
    cta: "Go Growth",
  },
  {
    id: "BUSINESS_PRO" as const,
    name: "Business Pro",
    priceInr: 5999,
    tagline: "Full AI workforce for growing teams",
    features: [
      "Everything in Growth",
      "Multi-employee seats",
      "Advanced AI agents",
      "WhatsApp automation (soon)",
      "Priority support",
    ],
    cta: "Go Pro",
  },
] as const;

export function planLabel(plan: PlanId) {
  return PLANS.find((p) => p.id === plan)?.name ?? plan;
}
