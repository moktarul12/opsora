import { esc } from "@/lib/flyers/render";

export function buildFlyerEmail(o: {
  businessName: string;
  address?: string;
  headline: string;
  message: string;
  ctaLabel: string;
  ctaHref: string;
  accent: string;
  onAccent: string;
  unsubscribeUrl: string;
  hasImage: boolean;
}) {
  const paragraphs = o.message
    .split(/\n{2,}/)
    .map((p) => `<p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#2b3640">${esc(p).replace(/\n/g, "<br>")}</p>`)
    .join("");

  const html = `<!doctype html><html><body style="margin:0;padding:0;background:#f3f1ec">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f1ec"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:10px;overflow:hidden;font-family:Helvetica,Arial,sans-serif">
${o.hasImage ? `<tr><td><img src="cid:flyer" alt="${esc(o.headline)}" width="600" style="display:block;width:100%;height:auto;border:0"></td></tr>` : ""}
<tr><td style="padding:24px 28px 8px">${paragraphs}</td></tr>
<tr><td align="center" style="padding:6px 28px 28px"><a href="${esc(o.ctaHref)}" style="display:inline-block;background:${esc(o.accent)};color:${esc(o.onAccent)};text-decoration:none;font-weight:700;font-size:15px;padding:13px 26px;border-radius:8px">${esc(o.ctaLabel)}</a></td></tr>
<tr><td style="background:#f8f7f4;padding:16px 28px;font-size:11px;line-height:1.5;color:#7a858e;text-align:center">
${esc(o.businessName)}${o.address ? ` · ${esc(o.address)}` : ""}<br>
You are receiving this because you are a contact of ${esc(o.businessName)}. <a href="${esc(o.unsubscribeUrl)}" style="color:#7a858e">Unsubscribe</a>
</td></tr></table></td></tr></table></body></html>`;

  const text = `${o.message}\n\n${o.ctaLabel}: ${o.ctaHref}\n\n--\n${o.businessName}${o.address ? `, ${o.address}` : ""}\nUnsubscribe: ${o.unsubscribeUrl}`;
  return { html, text };
}
