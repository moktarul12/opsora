"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { logoutAction } from "@/lib/actions/auth-actions";
import { useIntelligence } from "@/components/intelligence/intelligence-provider";
import {
  LayoutDashboard,
  Radar,
  Megaphone,
  Inbox,
  Bot,
  BarChart3,
  Settings,
  CreditCard,
  MessageSquare,
  LogOut,
  Share2,
  Globe2,
  BriefcaseBusiness,
  Sparkles,
  Command,
  Palette,
  Mail,
} from "lucide-react";

const NAV_GROUPS = [
  {
    label: "Command",
    items: [
      { href: "/dashboard", label: "Home", icon: LayoutDashboard },
      { href: "/manager", label: "AI Manager", icon: MessageSquare },
      { href: "/workforce", label: "Workforce", icon: Bot },
    ],
  },
  {
    label: "Growth",
    items: [
      { href: "/leads", label: "Leads", icon: Radar },
      { href: "/marketing", label: "Marketing", icon: Megaphone },
      { href: "/studio", label: "Flyer Studio", icon: Palette },
      { href: "/email", label: "Email", icon: Mail },
      { href: "/inbox", label: "Inbox", icon: Inbox },
      { href: "/intelligence", label: "Intelligence", icon: BarChart3 },
    ],
  },
  {
    label: "Channels",
    items: [
      { href: "/social", label: "Social HQ", icon: Share2 },
      { href: "/facebook", label: "Facebook", icon: Globe2 },
      { href: "/linkedin", label: "LinkedIn", icon: BriefcaseBusiness },
    ],
  },
  {
    label: "Account",
    items: [
      { href: "/plans", label: "Plans", icon: CreditCard },
      { href: "/settings", label: "Settings", icon: Settings },
    ],
  },
];

const MOBILE_NAV = NAV_GROUPS.flatMap((g) => g.items).slice(0, 7);

export function AppShell({
  children,
  orgName,
  plan,
}: {
  children: React.ReactNode;
  orgName: string;
  plan: string;
}) {
  const pathname = usePathname();
  const { openIntelligence } = useIntelligence();

  return (
    <div className="min-h-screen bg-[var(--ink)] text-[var(--fog)]">
      <div className="pointer-events-none fixed inset-0 opsora-glow opacity-80" />
      <div className="pointer-events-none fixed inset-0 opsora-noise opacity-[0.035]" />

      <div className="relative mx-auto flex min-h-screen max-w-[1500px]">
        <aside className="sticky top-0 hidden h-screen w-[248px] shrink-0 flex-col border-r border-white/[0.06] px-3 py-5 lg:flex">
          <Link href="/dashboard" className="mb-6 px-3">
            <div className="font-display text-[1.65rem] tracking-tight">Opsora</div>
            <div className="mt-0.5 text-[11px] uppercase tracking-[0.22em] text-[var(--muted)]">
              Business OS
            </div>
          </Link>

          <button
            type="button"
            onClick={() => openIntelligence()}
            className="mx-1 mb-5 flex items-center justify-between rounded-xl border border-[var(--signal)]/25 bg-[var(--signal)]/[0.08] px-3 py-2.5 text-left transition hover:bg-[var(--signal)]/[0.14]"
          >
            <span className="flex items-center gap-2 text-sm text-[var(--signal)]">
              <Sparkles size={15} />
              Ask Opsora
            </span>
            <span className="flex items-center gap-1 text-[10px] text-white/35">
              <Command size={10} />K
            </span>
          </button>

          <nav className="flex-1 space-y-5 overflow-y-auto px-1 pb-4">
            {NAV_GROUPS.map((group) => (
              <div key={group.label}>
                <div className="mb-1.5 px-2 text-[10px] font-medium uppercase tracking-[0.2em] text-white/30">
                  {group.label}
                </div>
                <div className="space-y-0.5">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const active =
                      pathname === item.href || pathname.startsWith(item.href + "/");
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={cn(
                          "flex items-center gap-3 rounded-lg px-2.5 py-2 text-[13px] transition",
                          active
                            ? "bg-white/[0.07] text-[var(--signal)] shadow-[inset_2px_0_0_0_var(--signal)]"
                            : "text-white/60 hover:bg-white/[0.04] hover:text-white"
                        )}
                      >
                        <Icon size={15} />
                        {item.label}
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>

          <div className="mt-auto rounded-xl border border-white/[0.06] bg-black/20 p-3">
            <div className="truncate text-sm font-medium">{orgName}</div>
            <div className="mt-0.5 text-xs text-[var(--muted)]">{plan} plan</div>
            <form action={logoutAction} className="mt-3">
              <button
                type="submit"
                className="flex items-center gap-2 text-xs text-white/45 transition hover:text-white"
              >
                <LogOut size={13} /> Sign out
              </button>
            </form>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-[var(--ink)]/75 backdrop-blur-xl">
            <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
              <div className="min-w-0 lg:hidden">
                <div className="font-display text-xl">Opsora</div>
              </div>
              <button
                type="button"
                onClick={() => openIntelligence()}
                className="hidden min-w-0 flex-1 items-center gap-3 rounded-xl border border-white/8 bg-white/[0.03] px-4 py-2.5 text-left text-sm text-white/45 transition hover:border-white/15 hover:text-white/70 lg:flex"
              >
                <Sparkles size={16} className="text-[var(--signal)]" />
                <span className="truncate">Ask Opsora anything about today’s growth work…</span>
                <span className="ml-auto flex items-center gap-1 rounded-md border border-white/10 px-1.5 py-0.5 text-[10px] text-white/35">
                  <Command size={10} />K
                </span>
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openIntelligence()}
                  className="inline-flex items-center gap-2 rounded-lg border border-[var(--signal)]/30 bg-[var(--signal)]/10 px-3 py-2 text-sm text-[var(--signal)] lg:hidden"
                >
                  <Sparkles size={14} /> AI
                </button>
                <Link
                  href="/settings"
                  className="hidden rounded-lg border border-white/8 px-3 py-2 text-sm text-white/60 hover:text-white sm:inline-flex"
                >
                  Settings
                </Link>
              </div>
            </div>
            <div className="flex gap-1 overflow-x-auto px-2 pb-2 lg:hidden">
              {MOBILE_NAV.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "whitespace-nowrap rounded-lg px-3 py-1.5 text-xs",
                    pathname.startsWith(item.href)
                      ? "bg-[var(--signal)]/15 text-[var(--signal)]"
                      : "text-white/55"
                  )}
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </header>

          <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
        </div>
      </div>

      <button
        type="button"
        onClick={() => openIntelligence()}
        className="fixed bottom-5 right-5 z-40 inline-flex h-12 w-12 items-center justify-center rounded-full border border-[var(--signal)]/40 bg-[var(--signal)] text-[var(--ink)] shadow-[0_12px_40px_rgba(196,163,90,0.35)] transition hover:scale-105 lg:hidden"
        aria-label="Open Opsora Intelligence"
      >
        <Sparkles size={20} />
      </button>
    </div>
  );
}
