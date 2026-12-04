import Link from "next/link";
import { PLANS } from "@/lib/plans";
import { Button } from "@/components/ui/button";

export default function LandingPage() {
  return (
    <div className="relative min-h-screen overflow-hidden bg-[var(--ink)] text-[var(--fog)]">
      <div className="pointer-events-none absolute inset-0 opsora-glow" />
      <div className="pointer-events-none absolute inset-0 opsora-grid opacity-60" />

      <header className="relative z-10 mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <div className="font-display text-2xl tracking-tight">Opsora</div>
        <div className="flex items-center gap-3">
          <Link href="/login" className="text-sm text-white/70 hover:text-white">
            Sign in
          </Link>
          <Link href="/signup">
            <Button size="sm">Start free</Button>
          </Link>
        </div>
      </header>

      <section className="relative z-10 mx-auto flex min-h-[78vh] max-w-6xl flex-col justify-center px-6 pb-16 pt-8">
        <p className="reveal text-sm uppercase tracking-[0.28em] text-[var(--steel)]">
          Opsora
        </p>
        <h1 className="reveal reveal-delay-1 font-display mt-4 max-w-4xl text-5xl leading-[1.05] tracking-tight sm:text-6xl lg:text-7xl">
          Your AI team takes care of growing it.
        </h1>
        <p className="reveal reveal-delay-2 mt-6 max-w-xl text-lg text-white/70">
          You focus on running your business. Opsora is the AI business operating system for
          CCTV and security companies — leads, marketing, inbox, and daily priorities in one
          command centre.
        </p>
        <div className="reveal reveal-delay-3 mt-8 flex flex-wrap gap-3">
          <Link href="/signup">
            <Button size="lg">Start on Free plan</Button>
          </Link>
          <Link href="/pricing">
            <Button size="lg" variant="secondary">
              See pricing
            </Button>
          </Link>
        </div>
        <p className="mt-6 text-sm text-[var(--muted)]">
          Free forever to explore. Connect OpenAI, Claude, Gemini, Groq, or OpenRouter in
          Settings.
        </p>
      </section>

      <section className="relative z-10 border-t border-white/8 bg-black/20 py-20">
        <div className="mx-auto max-w-6xl px-6">
          <h2 className="font-display text-3xl tracking-tight">One morning brief. Full growth team.</h2>
          <p className="mt-3 max-w-2xl text-white/65">
            Not another social scheduler. Opsora wakes up with your business memory and tells
            you what earns revenue today.
          </p>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              {
                title: "Today’s Activity",
                body: "Follow-ups, publish queues, quotation replies, and lead targets — prioritized before you open email.",
              },
              {
                title: "Lead Centre",
                body: "Discover apartments, shops, and warehouses in Bengaluru. Score, draft outreach, track to won.",
              },
              {
                title: "AI Workforce",
                body: "Ten specialized agents — manager, marketing, sales, email, designer — with human approval built in.",
              },
            ].map((card) => (
              <div key={card.title} className="panel rounded-xl p-6">
                <h3 className="font-display text-xl text-[var(--signal)]">{card.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-white/65">{card.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="relative z-10 py-20">
        <div className="mx-auto max-w-6xl px-6">
          <h2 className="font-display text-3xl">Start free. Upgrade when growth compounds.</h2>
          <div className="mt-10 grid gap-4 md:grid-cols-4">
            {PLANS.map((plan) => (
              <div
                key={plan.id}
                className={`panel rounded-xl p-5 ${"highlighted" in plan && plan.highlighted ? "ring-1 ring-[var(--signal)]/50" : ""}`}
              >
                <div className="text-sm text-[var(--muted)]">{plan.name}</div>
                <div className="mt-2 font-display text-3xl">
                  {plan.priceInr === 0 ? "₹0" : `₹${plan.priceInr.toLocaleString("en-IN")}`}
                </div>
                <p className="mt-2 text-xs text-white/55">{plan.tagline}</p>
                <ul className="mt-4 space-y-2 text-sm text-white/70">
                  {plan.features.slice(0, 4).map((f) => (
                    <li key={f}>· {f}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="mt-8">
            <Link href="/signup">
              <Button>Create free account</Button>
            </Link>
          </div>
        </div>
      </section>

      <footer className="relative z-10 border-t border-white/8 px-6 py-8 text-center text-sm text-white/40">
        Opsora — pilot for CCTV & security SMBs in Bengaluru
      </footer>
    </div>
  );
}
