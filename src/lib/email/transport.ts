import nodemailer from "nodemailer";
import { createHmac, timingSafeEqual } from "crypto";

export function buildTransport(a: { host: string; port: number; secure: boolean; username: string; password: string }) {
  return nodemailer.createTransport({
    host: a.host,
    port: a.port,
    secure: a.secure,
    auth: { user: a.username, pass: a.password },
    connectionTimeout: 12_000,
    greetingTimeout: 12_000,
    socketTimeout: 25_000,
  });
}

export function friendlyEmailError(err: unknown): string {
  const e = err as { code?: string; responseCode?: number; message?: string };
  const msg = e?.message || "Unknown error";
  if (e?.code === "EAUTH" || e?.responseCode === 535 || /invalid login|authentication/i.test(msg))
    return "The provider rejected the login. For Gmail and Outlook you need an app password, not your normal password.";
  if (e?.code === "ENOTFOUND" || e?.code === "EDNS") return "We could not find that mail server. Check the host name.";
  if (e?.code === "ECONNREFUSED" || e?.code === "ETIMEDOUT" || e?.code === "ESOCKET" || e?.code === "ECONNECTION")
    return "Could not reach the mail server. Check the port and the 'secure' setting (465 is usually secure, 587 is not).";
  if (/wrong version number|ssl/i.test(msg)) return "Secure setting does not match the port. Try port 465 with secure on, or 587 with it off.";
  return msg.slice(0, 220);
}

function secret() {
  return process.env.AUTH_SECRET || process.env.ENCRYPTION_KEY || "opsora-dev-unsubscribe";
}

const b64 = (s: string) => Buffer.from(s, "utf8").toString("base64url");

export function signUnsubscribe(orgId: string, email: string) {
  const payload = b64(`${orgId}|${email.toLowerCase()}`);
  const sig = createHmac("sha256", secret()).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyUnsubscribe(token: string): { orgId: string; email: string } | null {
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expected = createHmac("sha256", secret()).update(payload).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  const [orgId, email] = Buffer.from(payload, "base64url").toString("utf8").split("|");
  if (!orgId || !email) return null;
  return { orgId, email };
}

export function appBaseUrl() {
  return (process.env.APP_URL || process.env.NEXTAUTH_URL || "http://localhost:3000").replace(/\/$/, "");
}

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
