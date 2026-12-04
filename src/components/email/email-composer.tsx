"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, Send, Mail, Check, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { FlyerPreview } from "@/components/flyers/flyer-preview";
import { sendFlyerEmailAction, type SendResult } from "@/lib/actions/email-actions";
import { EMAIL_DAILY_CAP, EMAIL_PER_SEND_MAX } from "@/lib/email/presets";
import type { FlyerSpec } from "@/lib/flyers/types";
import { cn } from "@/lib/utils";

export type ComposerFlyer = { id: string; title: string; spec: FlyerSpec };
export type Contact = { key: string; id: string; kind: "lead" | "customer"; name: string; company: string; email: string; suppressed: boolean };

const field =
  "w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2.5 text-sm outline-none transition placeholder:text-white/30 focus:border-[var(--signal)]/50";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function defaultMessage(spec: FlyerSpec) {
  return `Hi {name},\n\n${spec.subhead || spec.headline.replace(/\*/g, "")}\n\nReply to this email or tap the button below and we will take care of the rest.\n\nThank you,\n${spec.business.name}`;
}

export function EmailComposer({
  connected,
  fromEmail,
  flyers,
  contacts,
  initialFlyerId,
  sentToday,
}: {
  connected: boolean;
  fromEmail?: string;
  flyers: ComposerFlyer[];
  contacts: Contact[];
  initialFlyerId?: string;
  sentToday: number;
}) {
  const router = useRouter();
  const first = flyers.find((f) => f.id === initialFlyerId) ?? flyers[0];
  const [flyerId, setFlyerId] = useState(first?.id ?? "");
  const flyer = flyers.find((f) => f.id === flyerId);

  const [subject, setSubject] = useState(first ? first.spec.headline.replace(/\*/g, "") : "");
  const [message, setMessage] = useState(first ? defaultMessage(first.spec) : "");
  const [touched, setTouched] = useState({ subject: false, message: false });
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [manual, setManual] = useState("");
  const [q, setQ] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [result, setResult] = useState<SendResult | null>(null);
  const [testNote, setTestNote] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const chooseFlyer = (id: string) => {
    setFlyerId(id);
    const f = flyers.find((x) => x.id === id);
    if (!f) return;
    if (!touched.subject) setSubject(f.spec.headline.replace(/\*/g, ""));
    if (!touched.message) setMessage(defaultMessage(f.spec));
  };

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return contacts.filter((c) => !s || `${c.name} ${c.company} ${c.email}`.toLowerCase().includes(s));
  }, [contacts, q]);

  const manualList = useMemo(() => Array.from(new Set(manual.split(/[\s,;]+/).filter(Boolean).map((x) => x.toLowerCase()))), [manual]);
  const manualValid = manualList.filter((e) => EMAIL_RE.test(e));
  const manualInvalid = manualList.length - manualValid.length;
  const total = picked.size + manualValid.length;
  const left = Math.max(0, EMAIL_DAILY_CAP - sentToday);

  const selectable = filtered.filter((c) => !c.suppressed);
  const allOn = selectable.length > 0 && selectable.every((c) => picked.has(c.key));
  const toggleAll = () =>
    setPicked((p) => {
      const n = new Set(p);
      if (allOn) selectable.forEach((c) => n.delete(c.key));
      else selectable.forEach((c) => n.add(c.key));
      return n;
    });

  const payload = (testOnly: boolean) => ({
    flyerId,
    leadIds: contacts.filter((c) => c.kind === "lead" && picked.has(c.key)).map((c) => c.id),
    customerIds: contacts.filter((c) => c.kind === "customer" && picked.has(c.key)).map((c) => c.id),
    manual,
    subject,
    message,
    testOnly,
  });

  if (!flyers.length)
    return (
      <section className="panel rounded-2xl p-8 text-center">
        <h2 className="font-display text-xl">You need a flyer to send</h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-white/55">Design one in the studio first. It takes about ten seconds.</p>
        <Link href="/studio" className="mt-5 inline-flex rounded-md bg-[var(--signal)] px-5 py-2.5 text-sm font-medium text-[var(--ink)]">
          Open Flyer Studio
        </Link>
      </section>
    );

  return (
    <section className={cn("grid gap-6 lg:grid-cols-[1fr_360px]", !connected && "opacity-60")} aria-disabled={!connected}>
      <div className="space-y-6">
        {/* 1 flyer */}
        <div className="panel rounded-2xl p-5">
          <div className="text-[11px] uppercase tracking-[0.2em] text-[var(--steel)]">1 · Choose the flyer</div>
          <div className="mt-3 flex gap-3 overflow-x-auto pb-2">
            {flyers.map((f) => (
              <button key={f.id} type="button" onClick={() => chooseFlyer(f.id)} aria-pressed={flyerId === f.id} className={cn("w-[120px] shrink-0 rounded-xl border p-1.5 text-left transition", flyerId === f.id ? "border-[var(--signal)] bg-[var(--signal)]/10" : "border-white/8 hover:border-white/25")}>
                <FlyerPreview spec={f.spec} box={{ w: 104, h: 104 }} className="mx-auto rounded" />
                <div className="mt-1.5 line-clamp-1 px-0.5 text-[11px] text-white/65">{f.title}</div>
              </button>
            ))}
          </div>
          {flyer && (flyer.spec.format === "story" || flyer.spec.format === "a4") && (
            <p className="mt-2 flex items-start gap-1.5 text-[11px] text-[var(--signal)]">
              <AlertTriangle size={12} className="mt-0.5 shrink-0" /> Tall flyers are small in an inbox. A Banner or Square version reads better.{" "}
              <Link href={`/studio/${flyer.id}`} className="underline">
                Change size
              </Link>
            </p>
          )}
        </div>

        {/* 2 recipients */}
        <div className="panel rounded-2xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-[11px] uppercase tracking-[0.2em] text-[var(--steel)]">2 · Who should get it?</div>
            <span className="text-xs text-white/45">{total} selected</span>
          </div>

          {contacts.length > 0 ? (
            <>
              <div className="mt-3 flex items-center gap-2">
                <div className="relative flex-1">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/35" />
                  <input className={cn(field, "pl-9")} placeholder="Search leads and customers" value={q} onChange={(e) => setQ(e.target.value)} />
                </div>
                <button type="button" onClick={toggleAll} className="shrink-0 rounded-lg border border-white/12 px-3 py-2.5 text-xs text-white/70 hover:bg-white/8">
                  {allOn ? "Clear" : "Select all"}
                </button>
              </div>
              <ul className="mt-3 max-h-64 divide-y divide-white/5 overflow-y-auto rounded-xl border border-white/8">
                {filtered.map((c) => (
                  <li key={c.key}>
                    <label className={cn("flex cursor-pointer items-center gap-3 px-3 py-2.5 text-sm transition hover:bg-white/[0.03]", c.suppressed && "cursor-not-allowed opacity-45")}>
                      <input
                        type="checkbox"
                        disabled={c.suppressed}
                        checked={picked.has(c.key)}
                        onChange={() =>
                          setPicked((p) => {
                            const n = new Set(p);
                            if (n.has(c.key)) n.delete(c.key);
                            else n.add(c.key);
                            return n;
                          })
                        }
                        className="accent-[var(--signal)]"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate">{c.name || c.company}</span>
                        <span className="block truncate text-[11px] text-white/40">
                          {c.email}
                          {c.company && c.name ? ` · ${c.company}` : ""}
                        </span>
                      </span>
                      <span className="rounded-full bg-white/8 px-2 py-0.5 text-[10px] text-white/50">{c.suppressed ? "Unsubscribed" : c.kind}</span>
                    </label>
                  </li>
                ))}
                {filtered.length === 0 && <li className="px-3 py-6 text-center text-sm text-white/40">No one matches that search.</li>}
              </ul>
            </>
          ) : (
            <p className="mt-3 rounded-lg bg-white/[0.04] px-3 py-3 text-sm text-white/50">
              No leads or customers with an email yet. Add addresses below, or find leads in <Link href="/leads" className="text-[var(--signal)] underline">Leads</Link>.
            </p>
          )}

          <label className="mt-4 block">
            <span className="mb-1 block text-xs text-white/55">Or add addresses (comma or new line)</span>
            <textarea rows={2} className={cn(field, "resize-none")} value={manual} onChange={(e) => setManual(e.target.value)} placeholder="owner@shop.in, manager@office.com" />
          </label>
          {manualInvalid > 0 && <p className="mt-1 text-[11px] text-red-300">{manualInvalid} entr{manualInvalid > 1 ? "ies don't" : "y doesn't"} look like an email and will be skipped.</p>}
          <p className="mt-3 text-[11px] leading-relaxed text-white/35">
            Only email people who know you or asked to hear from you. Up to {EMAIL_PER_SEND_MAX} per send and {EMAIL_DAILY_CAP} per day ({left} left today). Opted-out contacts are skipped automatically.
          </p>
        </div>

        {/* 3 message */}
        <div className="panel rounded-2xl p-5">
          <div className="text-[11px] uppercase tracking-[0.2em] text-[var(--steel)]">3 · Say a few words</div>
          <label className="mt-3 block">
            <span className="mb-1 block text-xs text-white/55">Subject</span>
            <input className={field} value={subject} maxLength={150} onChange={(e) => { setSubject(e.target.value); setTouched((t) => ({ ...t, subject: true })); }} />
          </label>
          <label className="mt-3 block">
            <span className="mb-1 flex justify-between text-xs text-white/55">
              Message <span className="text-white/30">{"{name}"} becomes their first name</span>
            </span>
            <textarea rows={7} className={cn(field, "resize-y leading-relaxed")} value={message} onChange={(e) => { setMessage(e.target.value); setTouched((t) => ({ ...t, message: true })); }} />
          </label>
        </div>
      </div>

      {/* preview + send */}
      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="text-[11px] uppercase tracking-[0.2em] text-[var(--steel)]">What they will see</div>
        <div className="mt-3 overflow-hidden rounded-xl bg-white text-black shadow-[0_18px_50px_rgba(0,0,0,0.45)]">
          <div className="border-b border-neutral-200 px-4 py-2.5 text-[11px] text-neutral-500">
            <div>
              <b className="text-neutral-800">{flyer?.spec.business.name}</b> &lt;{fromEmail || "you@yourbusiness.in"}&gt;
            </div>
            <div className="mt-0.5 truncate text-neutral-800">{subject || "Subject"}</div>
          </div>
          <div className="bg-neutral-100 p-3">
            <div className="overflow-hidden rounded-md bg-white shadow-sm">
              {flyer && <FlyerPreview spec={flyer.spec} />}
              <div className="px-4 py-4">
                <p className="whitespace-pre-line text-[12px] leading-relaxed text-neutral-700">{message.replace(/\{name\}/gi, "Priya")}</p>
                <div className="mt-3 text-center">
                  <span className="inline-block rounded-md px-4 py-2 text-[12px] font-bold" style={{ background: flyer?.spec.palette.accent, color: flyer?.spec.palette.onAccent }}>
                    {flyer?.spec.cta || "Call us"}
                  </span>
                </div>
              </div>
              <div className="bg-neutral-50 px-4 py-2 text-center text-[10px] text-neutral-400">Unsubscribe link added automatically</div>
            </div>
          </div>
        </div>

        <div className="mt-4 space-y-2">
          <Button
            className="w-full"
            size="lg"
            disabled={!connected || pending || total === 0 || !subject.trim() || !message.trim()}
            onClick={() => setConfirm(true)}
          >
            <Send size={15} /> {total ? `Send to ${total} ${total === 1 ? "person" : "people"}` : "Choose recipients"}
          </Button>
          <Button
            className="w-full"
            variant="secondary"
            disabled={!connected || pending || !subject.trim() || !message.trim()}
            onClick={() =>
              start(async () => {
                setTestNote(null);
                const r = await sendFlyerEmailAction(payload(true));
                setTestNote(r.ok ? `Test sent to ${fromEmail}. Check your inbox (and spam).` : r.error || "Test failed");
              })
            }
          >
            <Mail size={15} /> Send a test to myself
          </Button>
          {testNote && <p className="text-xs text-white/55">{testNote}</p>}
          {!connected && <p className="text-xs text-[var(--signal)]">Connect your email above to enable sending.</p>}
        </div>
      </aside>

      <Modal
        open={confirm}
        onClose={() => !pending && setConfirm(false)}
        title={`Send to ${total} ${total === 1 ? "person" : "people"}?`}
        description="Emails go out right away from your address. You cannot recall them."
        size="sm"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" disabled={pending} onClick={() => setConfirm(false)}>
              Not yet
            </Button>
            <Button
              disabled={pending}
              onClick={() =>
                start(async () => {
                  const r = await sendFlyerEmailAction(payload(false));
                  setConfirm(false);
                  setResult(r);
                  if (r.sent > 0) {
                    setPicked(new Set());
                    router.refresh();
                  }
                })
              }
            >
              {pending ? "Sending…" : "Send now"}
            </Button>
          </div>
        }
      >
        <ul className="space-y-2 text-sm text-white/70">
          <li className="flex gap-2"><Check size={15} className="mt-0.5 shrink-0 text-emerald-400" /> Flyer: {flyer?.title}</li>
          <li className="flex gap-2"><Check size={15} className="mt-0.5 shrink-0 text-emerald-400" /> Subject: {subject}</li>
          <li className="flex gap-2"><Check size={15} className="mt-0.5 shrink-0 text-emerald-400" /> Every email has an unsubscribe link</li>
          <li className="flex gap-2"><Check size={15} className="mt-0.5 shrink-0 text-emerald-400" /> {left - total} sends left today after this</li>
        </ul>
      </Modal>

      <Modal
        open={!!result}
        onClose={() => setResult(null)}
        title={result?.sent ? `Sent to ${result.sent}` : "Nothing was sent"}
        size="sm"
        footer={<div className="flex justify-end"><Button onClick={() => setResult(null)}>Done</Button></div>}
      >
        {result && (
          <div className="space-y-3 text-sm">
            {result.error && <p className="rounded-lg bg-red-500/10 px-3 py-2 text-red-200">{result.error}</p>}
            {result.sent > 0 && <p className="text-emerald-300">{result.sent} delivered to your mail provider.</p>}
            {result.failures.length > 0 && (
              <div>
                <div className="text-white/60">{result.failed} failed:</div>
                <ul className="mt-1 list-disc pl-5 text-xs text-white/50">{result.failures.slice(0, 5).map((f) => <li key={f.email}>{f.email}: {f.reason}</li>)}</ul>
              </div>
            )}
            {result.skipped.length > 0 && (
              <div>
                <div className="text-white/60">{result.skipped.length} skipped:</div>
                <ul className="mt-1 list-disc pl-5 text-xs text-white/50">{result.skipped.slice(0, 5).map((f) => <li key={f.email}>{f.email}: {f.reason}</li>)}</ul>
              </div>
            )}
          </div>
        )}
      </Modal>
    </section>
  );
}
