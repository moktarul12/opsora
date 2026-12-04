import { requireOrg } from "@/lib/session";
import { completeOnboardingAction } from "@/lib/actions/onboarding-actions";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { redirect } from "next/navigation";

export default async function OnboardingPage() {
  const { org } = await requireOrg();
  if (org.onboardingDone) redirect("/dashboard");

  return (
    <div className="mx-auto max-w-2xl">
      <p className="text-sm uppercase tracking-[0.2em] text-[var(--steel)]">Onboarding</p>
      <h1 className="mt-2 font-display text-4xl">Set up your AI business profile</h1>
      <p className="mt-3 text-white/65">
        Opsora builds your daily plan from this profile. Pilot vertical: CCTV & security in
        Bengaluru.
      </p>

      <form action={completeOnboardingAction} className="panel mt-8 space-y-4 rounded-xl p-6">
        <div>
          <label className="mb-1 block text-xs text-white/55">Business legal name</label>
          <Input name="legalName" defaultValue={org.name} required />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs text-white/55">Phone</label>
            <Input name="phone" placeholder="+91 …" />
          </div>
          <div>
            <label className="mb-1 block text-xs text-white/55">Business email</label>
            <Input name="email" type="email" placeholder="hello@…" />
          </div>
        </div>
        <div>
          <label className="mb-1 block text-xs text-white/55">City</label>
          <Input name="city" defaultValue="Bengaluru" />
        </div>
        <div>
          <label className="mb-1 block text-xs text-white/55">Service areas (comma separated)</label>
          <Input name="serviceAreas" defaultValue="Whitefield, HSR Layout, Koramangala, Electronic City" />
        </div>
        <div>
          <label className="mb-1 block text-xs text-white/55">What you do</label>
          <Textarea
            name="description"
            placeholder="We install CCTV, IP cameras, video door phones and AMC for homes, apartments and businesses."
          />
        </div>
        <label className="flex items-start gap-3 rounded-md border border-[var(--signal)]/30 bg-[var(--signal)]/10 p-4 text-sm">
          <input type="checkbox" name="loadDemo" value="true" defaultChecked className="mt-1" />
          <span>
            <strong className="text-[var(--signal)]">Load SecureVision demo data</strong>
            <span className="mt-1 block text-white/65">
              Seeds ~40 leads, inbox threads, marketing calendar, and today&apos;s AI action plan so
              you can feel the full product immediately.
            </span>
          </span>
        </label>
        <Button type="submit" size="lg" className="w-full">
          Launch Opsora
        </Button>
      </form>
    </div>
  );
}
