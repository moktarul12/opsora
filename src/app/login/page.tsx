import Link from "next/link";
import { AuthForm } from "@/components/auth/auth-form";
import { loginAction } from "@/lib/actions/auth-actions";

export default function LoginPage() {
  return (
    <div className="relative flex min-h-screen items-center justify-center px-4">
      <div className="pointer-events-none absolute inset-0 opsora-glow" />
      <div className="panel relative w-full max-w-md rounded-2xl p-8">
        <Link href="/" className="font-display text-2xl">
          Opsora
        </Link>
        <h1 className="mt-4 font-display text-3xl">Welcome back</h1>
        <p className="mt-2 text-sm text-white/60">Sign in to your AI business command centre.</p>
        <div className="mt-6">
          <AuthForm mode="login" action={loginAction} />
        </div>
        <p className="mt-6 text-center text-sm text-white/50">
          New here?{" "}
          <Link href="/signup" className="text-[var(--signal)]">
            Start free
          </Link>
        </p>
      </div>
    </div>
  );
}
