"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, ExternalLink, Loader2, Mail, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { EMAIL_PRESETS } from "@/lib/email/presets";
import { connectEmailAction, disconnectEmailAction } from "@/lib/actions/email-actions";
import { cn } from "@/lib/utils";

const field =
  "w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2.5 text-sm outline-none transition placeholder:text-white/30 focus:border-[var(--signal)]/50";

export type EmailAccountView = {
  provider: string;
  host: string;
  port: number;
  secure: boolean;
  username: string;
  fromName: string;
  fromEmail: string;
  status: string;
  lastError: string | null;
  verifiedAt: string | null;
} | null;

export function EmailConnect({
  account,
  orgName,
  startOpen,
}: {
  account: EmailAccountView;
  orgName: string;
  startOpen: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  // Open after hydration: the modal is a portal and must not render on the server
  useEffect(() => {
    if (startOpen && account?.status !== "CONNECTED") setOpen(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [confirmOff, setConfirmOff] = useState(false);
  const [preset, setPreset] = useState(account?.provider || "gmail");
  const base = EMAIL_PRESETS.find((p) => p.id === preset) ?? EMAIL_PRESETS[0];
  const [host, setHost] = useState(account?.host || base.host);
  const [port, setPort] = useState(account?.port || base.port);
  const [secure, setSecure] = useState(account?.secure ?? base.secure);
  const [username, setUsername] = useState(account?.username || "");
  const [password, setPassword] = useState("");
  const [fromName, setFromName] = useState(account?.fromName || orgName);
  const [fromEmail, setFromEmail] = useState(account?.fromEmail || "");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const pick = (id: string) => {
    const p = EMAIL_PRESETS.find((x) => x.id === id)!;
    setPreset(id);
    setHost(p.host);
    setPort(p.port);
    setSecure(p.secure);
    setError(null);
  };

  const connected = account?.status === "CONNECTED";

  return (
    <>
      <section className="panel rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className={cn("flex h-11 w-11 items-center justify-center rounded-xl", connected ? "bg-emerald-500/15 text-emerald-300" : "bg-white/6 text-white/60")}>
              <Mail size={20} />
            </span>
            <div>
              <h2 className="font-display text-xl">{connected ? "Email is connected" : "Connect your email"}</h2>
              <p className="text-sm text-white/50">
                {connected
                  ? `Sending as ${account!.fromName} <${account!.fromEmail}> via ${account!.host}`
                  : "Send flyers from your own address, so replies come straight to you."}
              </p>
              {account?.status === "ERROR" && account.lastError && <p className="mt-1 text-xs text-red-300">Last problem: {account.lastError}</p>}
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant={connected ? "secondary" : "primary"} onClick={() => setOpen(true)}>
              {connected ? "Edit settings" : "Connect email"}
            </Button>
            {account && (
              <Button variant="ghost" onClick={() => setConfirmOff(true)}>
                Disconnect
              </Button>
            )}
          </div>
        </div>
        <p className="mt-4 flex items-start gap-2 text-[12px] leading-relaxed text-white/40">
          <ShieldCheck size={14} className="mt-0.5 shrink-0 text-white/40" />
          This is a real SMTP connection. Your app password is encrypted, never shown again, and we only send what you approve. Every email carries an unsubscribe link and opted-out people are skipped automatically.
        </p>
      </section>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Connect your email"
        description="We verify the login with your provider before saving anything."
        size="md"
        footer={
          <div className="flex items-center justify-between gap-3">
            <span className="min-h-[20px] text-xs text-red-300">{error}</span>
            <div className="flex gap-2">
              <Button variant="ghost" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button
                disabled={pending}
                onClick={() =>
                  start(async () => {
                    setError(null);
                    const r = await connectEmailAction({ provider: preset, host, port, secure, username, password, fromName, fromEmail: fromEmail || username });
                    if (!r.ok) setError(r.error || "Could not connect");
                    else {
                      setOpen(false);
                      setPassword("");
                      router.refresh();
                    }
                  })
                }
              >
                {pending ? (
                  <>
                    <Loader2 size={14} className="animate-spin" /> Verifying…
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={14} /> Verify & connect
                  </>
                )}
              </Button>
            </div>
          </div>
        }
      >
        <div className="space-y-4">
          <div>
            <div className="mb-2 text-xs text-white/55">Your email provider</div>
            <div className="flex flex-wrap gap-1.5">
              {EMAIL_PRESETS.map((p) => (
                <button key={p.id} type="button" onClick={() => pick(p.id)} aria-pressed={preset === p.id} className={cn("rounded-lg border px-3 py-1.5 text-xs transition", preset === p.id ? "border-[var(--signal)]/60 bg-[var(--signal)]/12 text-[var(--signal)]" : "border-white/10 text-white/60 hover:border-white/25")}>
                  {p.label}
                </button>
              ))}
            </div>
            <p className="mt-3 rounded-lg bg-white/[0.04] px-3 py-2 text-xs leading-relaxed text-white/60">
              {base.help}{" "}
              {base.helpUrl && (
                <a href={base.helpUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[var(--signal)] hover:underline">
                  Open <ExternalLink size={10} />
                </a>
              )}
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block sm:col-span-2">
              <span className="mb-1 block text-xs text-white/55">Email address (login)</span>
              <input className={field} type="email" autoComplete="off" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="you@yourbusiness.in" />
            </label>
            <label className="block sm:col-span-2">
              <span className="mb-1 block text-xs text-white/55">App password {account && <span className="text-white/30">(leave blank to keep the saved one)</span>}</span>
              <input className={field} type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="16-character app password" />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs text-white/55">Sender name</span>
              <input className={field} value={fromName} onChange={(e) => setFromName(e.target.value)} />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs text-white/55">Send from</span>
              <input className={field} type="email" value={fromEmail} onChange={(e) => setFromEmail(e.target.value)} placeholder={username || "same as login"} />
            </label>
          </div>

          {preset === "custom" && (
            <div className="grid gap-3 sm:grid-cols-[1fr_100px_auto]">
              <label className="block">
                <span className="mb-1 block text-xs text-white/55">SMTP host</span>
                <input className={field} value={host} onChange={(e) => setHost(e.target.value)} placeholder="smtp.example.com" />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs text-white/55">Port</span>
                <input className={field} type="number" value={port} onChange={(e) => setPort(Number(e.target.value))} />
              </label>
              <label className="flex items-end gap-2 pb-2.5 text-xs text-white/60">
                <input type="checkbox" checked={secure} onChange={(e) => setSecure(e.target.checked)} className="accent-[var(--signal)]" /> Secure (SSL)
              </label>
            </div>
          )}
        </div>
      </Modal>

      <Modal
        open={confirmOff}
        onClose={() => setConfirmOff(false)}
        title="Disconnect email?"
        description="Your saved password is deleted. Past send history stays."
        size="sm"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setConfirmOff(false)}>
              Keep connected
            </Button>
            <Button
              variant="danger"
              onClick={() =>
                start(async () => {
                  await disconnectEmailAction();
                  setConfirmOff(false);
                  router.refresh();
                })
              }
            >
              Disconnect
            </Button>
          </div>
        }
      >
        <p className="text-sm text-white/60">You can reconnect any time with a new app password.</p>
      </Modal>
    </>
  );
}
