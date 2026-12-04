export const DEMO_LINKEDIN_ORGS = [
  {
    urn: "urn:li:organization:9001001",
    name: "SecureVision CCTV Solutions",
    industry: "Security and Investigations",
    followers: 2140,
  },
  {
    urn: "urn:li:organization:9001002",
    name: "SecureVision Commercial Security",
    industry: "Facilities Services",
    followers: 860,
  },
];

export const LINKEDIN_B2B_CALENDAR = [
  {
    format: "thought_leadership",
    title: "The facility manager's CCTV ROI checklist",
    hook: "Most office camera projects fail before installation — in the brief.",
  },
  {
    format: "carousel",
    title: "6 camera placements every warehouse forgets",
    hook: "Slide 1: The loading bay blind spot that costs inventory.",
  },
  {
    format: "case_snippet",
    title: "How a 16-camera IP stack cut after-hours incidents",
    hook: "A Bengaluru mid-size office. 45 days. One measurable outcome.",
  },
  {
    format: "offer",
    title: "Free site inspection for facility teams this month",
    hook: "No pitch deck first. Walk the floor with us.",
  },
  {
    format: "poll",
    title: "What blocks CCTV upgrades in your building?",
    hook: "Budget · Cabling · Committee approval · Vendor trust",
  },
  {
    format: "document",
    title: "AMC one-pager for apartment associations",
    hook: "A clean PDF associations can forward to the secretary.",
  },
  {
    format: "employee_advocacy",
    title: "Owner voice: why we still do free inspections",
    hook: "If we cannot earn the site visit, we have not earned the install.",
  },
];

export function carouselForTheme(theme: string, business: string) {
  return [
    { n: 1, title: theme, body: `${business} · Bengaluru security systems` },
    { n: 2, title: "The problem", body: "Blind spots, delayed AMC, and quotes that ignore cabling reality." },
    { n: 3, title: "What good looks like", body: "Coverage map → camera mix → retention → remote view → AMC." },
    { n: 4, title: "Proof", body: "Site inspection first. Hardware second. Lifetime service third." },
    { n: 5, title: "Next step", body: "Comment SITE or DM your pin code for a free inspection slot." },
  ];
}

export const LINKEDIN_NETWORK_SUGGESTIONS = [
  {
    name: "Facility Managers India",
    kind: "Group / page",
    reason: "Decision-makers for office and campus camera upgrades.",
  },
  {
    name: "CREDAI Bengaluru professionals",
    kind: "Network",
    reason: "Developer relationships for new-build CCTV packages.",
  },
  {
    name: "Hikvision / Dahua channel partners",
    kind: "Brand ecosystem",
    reason: "Mention brands in copy with links — do not auto-tag people.",
  },
  {
    name: "Apartment association secretaries (Bengaluru)",
    kind: "Buyer persona",
    reason: "Best reached via thoughtful posts + approved comments, not spam DMs.",
  },
];
