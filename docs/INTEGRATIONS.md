# Social integrations — how Opsora really works

## Short answer

**Today, Connect Facebook / LinkedIn / Instagram is a demo simulation by default.**

- No Meta or LinkedIn login popup
- No access tokens from those platforms (unless you configure live OAuth env vars)
- “Publish” updates the Opsora database and audit log only
- Demo Pages / company orgs are hardcoded fixtures

This is intentional for the pilot MVP so product UX can be tested before App Review.

## Architecture

```
Owner
  ├─ Try demo workspace  → local Integration(mode=demo) + fixture Pages
  └─ Connect real OAuth  → /api/integrations/{provider}/start
                              → provider authorize
                              → /callback exchanges code
                              → Integration(mode=live) + encrypted token
```

### Modes

| Mode | Meaning |
|------|---------|
| `disconnected` | Not connected |
| `demo` | Local simulation for UX |
| `live` | Real OAuth token stored (encrypted in Integration.metadata) |

### Env gates for live OAuth

- Facebook / Instagram: `FACEBOOK_APP_ID`, `FACEBOOK_APP_SECRET`, `FACEBOOK_REDIRECT_URI`
- LinkedIn: `LINKEDIN_CLIENT_ID`, `LINKEDIN_CLIENT_SECRET`, `LINKEDIN_REDIRECT_URI`

If any required var is missing, the Live Connect button stays disabled and start route returns `501`.

## Platform reality (rethink)

1. **Facebook Pages** — possible after Meta App Review (`pages_manage_posts`, etc.). Development mode can use team-role testers.
2. **Instagram** — not a separate login for business publishing; it rides Meta Graph via a linked Facebook Page + IG Professional account.
3. **LinkedIn Company** — hardest: needs LinkedIn Marketing / Community Management partner products. Personal profile posting ≠ company page posting.
4. **Do not market** “AI grows your followers.” Market “AI prepares and publishes approved content.”

## Recommended build sequence (real)

1. Meta Development app → team Pages only → list Pages → publish with approval
2. Instagram Content Publishing on the same Meta app
3. Apply for Meta App Review early (weeks)
4. LinkedIn partner application in parallel
5. Keep demo mode forever as a sales sandbox

## What still needs building for full live publish

- Exchange short-lived → long-lived tokens; refresh jobs
- Fetch real `/me/accounts` (FB) and organization ACLs (LI) into `FacebookPage` / `LinkedInOrganization`
- Page access tokens per Page
- Graph publish + schedule endpoints behind `mode === "live"`
- Webhooks for comments → lead pipeline

---

## Flyer Studio, email and promotion (what is real)

| Piece | Status |
| --- | --- |
| Flyer design, live preview, PNG / SVG export, print | **Real.** One SVG renderer (`src/lib/flyers/render.ts`) feeds the editor, thumbnails, browser export, server PNG (`/api/flyers/[id]/png`) and the email attachment, so they always match. |
| Pasted business info to flyer fields | **Real.** Rule-based parser (`parse.ts`), no AI key needed. |
| Rewrite copy from 3 angles | **Real with a live LLM key** (Settings); otherwise built-in angles. |
| Email connection | **Real SMTP** via nodemailer. The login is verified before saving; the app password is AES-256-GCM encrypted. Gmail/Outlook/Yahoo need an *app password*. |
| Email sending | **Real.** Per-recipient send, JPEG flyer attached inline, `List-Unsubscribe` (+ one-click POST), signed unsubscribe link, opt-out list honoured, 50 per send / 100 per day caps, every send logged. |
| Promotion to Facebook / Instagram / LinkedIn | **Drafts only.** Creates approval-queue posts with the flyer attached (single or 3-wave schedule). Publishing still follows each channel's demo/live mode above. |
| WhatsApp | **Share link.** Opens `wa.me` with the caption; the user attaches the downloaded image. No WhatsApp Business API. |

Notes:

- `APP_URL` (falls back to `NEXTAUTH_URL`) must be a public URL in production, otherwise unsubscribe links in emails will not work for recipients.
- Server PNG/email images are rasterised by `sharp` using fonts installed on the server. The renderer uses Georgia/Helvetica stacks; on a minimal Linux image install `fonts-liberation` (and optionally a serif such as `fonts-dejavu`) so text does not fall back to boxes.
- Flyer logos live on `BusinessProfile.logoUrl` (a downscaled data URL), not inside every flyer.
- Send only to people who know the business or asked to hear from it. Gmail allows roughly 500 messages a day; Opsora caps at 100.
