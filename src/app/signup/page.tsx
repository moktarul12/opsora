import Link from "next/link";
import { AuthForm } from "@/components/auth/auth-form";
import { signupAction } from "@/lib/actions/auth-actions";

export default function SignupPage() {
  return (
    <div className="relative flex min-h-screen items-center justify-center px-4">
      <div className="pointer-events-none absolute inset-0 opsora-glow" />
      <div className="panel relative w-full max-w-md rounded-2xl p-8">
        <Link href="/" className="font-display text-2xl">
          Opsora
        </Link>
        <h1 className="mt-4 font-display text-3xl">Start on Free</h1>
        <p className="mt-2 text-sm text-white/60">
          No card required. Connect LLM providers later in Settings.
        </p>
        <div className="mt-6">
          <AuthForm mode="signup" action={signupAction} />
        </div>
        <p className="mt-6 text-center text-sm text-white/50">
          Already have an account?{" "}
          <Link href="/login" className="text-[var(--signal)]">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
