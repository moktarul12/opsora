"use server";

import { prisma } from "@/lib/db";
import { requireOnboarded } from "@/lib/session";
import { encryptSecret, decryptSecret } from "@/lib/crypto";
import { revalidatePath } from "next/cache";
import { EMAIL_DAILY_CAP, EMAIL_PER_SEND_MAX } from "@/lib/email/presets";
import { appBaseUrl, buildTransport, EMAIL_RE, friendlyEmailError, signUnsubscribe, verifyUnsubscribe } from "@/lib/email/transport";
import { buildFlyerEmail } from "@/lib/email/template";
import { flyerToJpeg, loadFlyerSpec } from "@/lib/flyers/image";

type ConnectInput = {
  provider: string;
  host: string;
  port: number;
  secure: boolean;
  username: string;
  password: string;
  fromName: string;
  fromEmail: string;
};

export async function connectEmailAction(input: ConnectInput): Promise<{ ok: boolean; error?: string }> {
  const { org } = await requireOnboarded();
  const host = String(input.host || "").trim();
  const username = String(input.username || "").trim();
  const fromEmail = String(input.fromEmail || username).trim().toLowerCase();
  const fromName = String(input.fromName || org.name).trim().slice(0, 80);
  const port = Number(input.port) || 587;

  if (!host || !username) return { ok: false, error: "Enter the mail server and your login." };
  if (!EMAIL_RE.test(fromEmail)) return { ok: false, error: "The 'send from' address does not look right." };

  // Keep the stored password if the user left it blank while editing.
  const existing = await prisma.emailAccount.findUnique({ where: { organizationId: org.id } });
  let password = String(input.password || "");
  if (!password && existing) password = decryptSecret(existing.encryptedPassword);
  if (!password) return { ok: false, error: "Enter your app password." };

  try {
    await buildTransport({ host, port, secure: !!input.secure, username, password }).verify();
  } catch (err) {
    const message = friendlyEmailError(err);
    await prisma.emailAccount.updateMany({ where: { organizationId: org.id }, data: { status: "ERROR", lastError: message } });
    return { ok: false, error: message };
  }

  const data = {
    provider: String(input.provider || "custom"),
    host,
    port,
    secure: !!input.secure,
    username,
    encryptedPassword: encryptSecret(password),
    fromName,
    fromEmail,
    status: "CONNECTED",
    lastError: null,
    verifiedAt: new Date(),
  };
  await prisma.emailAccount.upsert({ where: { organizationId: org.id }, create: { organizationId: org.id, ...data }, update: data });
  await prisma.auditLog.create({ data: { organizationId: org.id, action: "email.connected", detail: `${data.provider}: ${fromEmail}` } });
  revalidatePath("/email");
  revalidatePath("/settings");
  return { ok: true };
}

export async function disconnectEmailAction(): Promise<void> {
  const { org } = await requireOnboarded();
  await prisma.emailAccount.deleteMany({ where: { organizationId: org.id } });
  await prisma.auditLog.create({ data: { organizationId: org.id, action: "email.disconnected" } });
  revalidatePath("/email");
  revalidatePath("/settings");
}

export type SendResult = {
  ok: boolean;
  error?: string;
  sent: number;
  failed: number;
  skipped: { email: string; reason: string }[];
  failures: { email: string; reason: string }[];
};

function firstName(s?: string | null) {
  return (s || "").trim().split(/\s+/)[0] || "";
}

export async function sendFlyerEmailAction(input: {
  flyerId: string;
  leadIds: string[];
  customerIds: string[];
  manual: string;
  subject: string;
  message: string;
  testOnly?: boolean;
}): Promise<SendResult> {
  const { org } = await requireOnboarded();
  const empty: SendResult = { ok: false, sent: 0, failed: 0, skipped: [], failures: [] };

  const account = await prisma.emailAccount.findUnique({ where: { organizationId: org.id } });
  if (!account || account.status !== "CONNECTED") return { ...empty, error: "Connect your email first." };

  const loaded = await loadFlyerSpec(org.id, input.flyerId);
  if (!loaded) return { ...empty, error: "Flyer not found." };

  const subject = String(input.subject || "").trim().slice(0, 150);
  const message = String(input.message || "").trim().slice(0, 4000);
  if (!subject) return { ...empty, error: "Add a subject line." };
  if (!message) return { ...empty, error: "Write a short message." };

  // Build recipient list (dedupe, validate, honour opt-outs)
  type Rec = { email: string; name: string };
  const map = new Map<string, Rec>();
  const skipped: { email: string; reason: string }[] = [];

  if (input.testOnly) {
    map.set(account.fromEmail, { email: account.fromEmail, name: firstName(account.fromName) });
  } else {
    const [leads, customers] = await Promise.all([
      input.leadIds.length ? prisma.lead.findMany({ where: { organizationId: org.id, id: { in: input.leadIds } } }) : [],
      input.customerIds.length ? prisma.customer.findMany({ where: { organizationId: org.id, id: { in: input.customerIds } } }) : [],
    ]);
    for (const l of leads) {
      const e = l.email?.trim().toLowerCase();
      if (e && EMAIL_RE.test(e)) map.set(e, { email: e, name: firstName(l.contactName) || l.companyName });
    }
    for (const c of customers) {
      const e = c.email?.trim().toLowerCase();
      if (e && EMAIL_RE.test(e)) map.set(e, { email: e, name: firstName(c.name) });
    }
    for (const raw of String(input.manual || "").split(/[\s,;]+/).filter(Boolean)) {
      const e = raw.toLowerCase();
      if (!EMAIL_RE.test(e)) skipped.push({ email: raw, reason: "Not a valid address" });
      else if (!map.has(e)) map.set(e, { email: e, name: "" });
    }
    const suppressed = await prisma.emailSuppression.findMany({ where: { organizationId: org.id, email: { in: Array.from(map.keys()) } } });
    for (const s of suppressed) {
      map.delete(s.email);
      skipped.push({ email: s.email, reason: "Unsubscribed" });
    }
  }

  const recipients = Array.from(map.values());
  if (!recipients.length) return { ...empty, skipped, error: "No valid recipients to send to." };
  if (recipients.length > EMAIL_PER_SEND_MAX) return { ...empty, skipped, error: `Send to at most ${EMAIL_PER_SEND_MAX} people at a time.` };

  if (!input.testOnly) {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const today = await prisma.emailLog.count({ where: { organizationId: org.id, status: "SENT", createdAt: { gte: startOfDay } } });
    if (today + recipients.length > EMAIL_DAILY_CAP)
      return { ...empty, skipped, error: `Daily limit is ${EMAIL_DAILY_CAP} emails. You have ${Math.max(0, EMAIL_DAILY_CAP - today)} left today.` };
  }

  let image: Buffer | null = null;
  try {
    image = await flyerToJpeg(loaded.spec, 1200);
  } catch {
    image = null;
  }

  const transporter = buildTransport({ host: account.host, port: account.port, secure: account.secure, username: account.username, password: decryptSecret(account.encryptedPassword) });
  const spec = loaded.spec;
  const phone = spec.business.phone.replace(/[^\d+]/g, "");
  const ctaHref = phone ? `tel:${phone}` : `mailto:${account.fromEmail}`;
  const ctaLabel = spec.cta.trim() || (phone ? "Call us" : "Reply to this email");
  const headline = spec.headline.replace(/\*/g, "");

  let sent = 0;
  const failures: { email: string; reason: string }[] = [];

  for (const r of recipients) {
    const unsubUrl = `${appBaseUrl()}/unsubscribe?t=${encodeURIComponent(signUnsubscribe(org.id, r.email))}`;
    const personal = message.replace(/\{name\}/gi, r.name || "there");
    const { html, text } = buildFlyerEmail({
      businessName: spec.business.name,
      address: spec.business.address,
      headline,
      message: personal,
      ctaLabel,
      ctaHref,
      accent: spec.palette.accent,
      onAccent: spec.palette.onAccent,
      unsubscribeUrl: unsubUrl,
      hasImage: !!image,
    });
    try {
      await transporter.sendMail({
        from: { name: account.fromName, address: account.fromEmail },
        to: r.email,
        subject: input.testOnly ? `[Test] ${subject}` : subject,
        text,
        html,
        attachments: image ? [{ filename: "flyer.jpg", content: image, cid: "flyer", contentType: "image/jpeg" }] : [],
        headers: {
          "List-Unsubscribe": `<${unsubUrl}>`,
          "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
        },
      });
      sent++;
      if (!input.testOnly)
        await prisma.emailLog.create({ data: { organizationId: org.id, toEmail: r.email, subject, status: "SENT", flyerId: input.flyerId } });
    } catch (err) {
      const reason = friendlyEmailError(err);
      failures.push({ email: r.email, reason });
      if (!input.testOnly)
        await prisma.emailLog.create({ data: { organizationId: org.id, toEmail: r.email, subject, status: "FAILED", error: reason, flyerId: input.flyerId } });
    }
  }

  await prisma.auditLog.create({
    data: {
      organizationId: org.id,
      action: input.testOnly ? "email.test_sent" : "email.flyer_sent",
      detail: `${input.flyerId}: ${sent} sent, ${failures.length} failed`,
    },
  });
  revalidatePath("/email");
  revalidatePath("/studio");
  return { ok: sent > 0, sent, failed: failures.length, skipped, failures, error: sent === 0 ? failures[0]?.reason || "Nothing was sent." : undefined };
}

/** Public: used by the unsubscribe page. No session; authorised by the signed token. */
export async function unsubscribeAction(token: string): Promise<{ ok: boolean }> {
  const v = verifyUnsubscribe(token);
  if (!v) return { ok: false };
  await prisma.emailSuppression.upsert({
    where: { organizationId_email: { organizationId: v.orgId, email: v.email } },
    create: { organizationId: v.orgId, email: v.email, reason: "unsubscribed" },
    update: {},
  });
  await prisma.auditLog.create({ data: { organizationId: v.orgId, action: "email.unsubscribed", detail: v.email } }).catch(() => {});
  return { ok: true };
}

export async function removeSuppressionAction(formData: FormData): Promise<void> {
  const { org } = await requireOnboarded();
  const id = String(formData.get("id") || "");
  await prisma.emailSuppression.deleteMany({ where: { id, organizationId: org.id } });
  revalidatePath("/email");
}
