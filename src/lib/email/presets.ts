export type EmailPreset = {
  id: string;
  label: string;
  host: string;
  port: number;
  secure: boolean;
  help: string;
  helpUrl?: string;
};

export const EMAIL_PRESETS: EmailPreset[] = [
  {
    id: "gmail",
    label: "Gmail / Google Workspace",
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    help: "Turn on 2-step verification, then create an App Password. Use that 16-character password here, not your normal one.",
    helpUrl: "https://myaccount.google.com/apppasswords",
  },
  {
    id: "outlook",
    label: "Outlook / Microsoft 365",
    host: "smtp.office365.com",
    port: 587,
    secure: false,
    help: "SMTP sign-in must be enabled for your mailbox. If you use two-step sign-in, create an app password.",
  },
  {
    id: "zoho",
    label: "Zoho Mail (India)",
    host: "smtp.zoho.in",
    port: 465,
    secure: true,
    help: "Use your Zoho address and an application-specific password from Zoho Account settings.",
  },
  {
    id: "yahoo",
    label: "Yahoo Mail",
    host: "smtp.mail.yahoo.com",
    port: 465,
    secure: true,
    help: "Generate an app password in Yahoo Account Security.",
  },
  {
    id: "custom",
    label: "Other (your own SMTP)",
    host: "",
    port: 587,
    secure: false,
    help: "Ask your hosting provider for the SMTP host, port, username and password.",
  },
];

export const EMAIL_DAILY_CAP = 100;
export const EMAIL_PER_SEND_MAX = 50;
