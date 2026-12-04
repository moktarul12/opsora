export type DemoFacebookPage = {
  pageId: string;
  name: string;
  category: string;
  followers: number;
};

/** Pages an owner might manage — used until Meta app review unlocks live OAuth. */
export const DEMO_FACEBOOK_PAGES: DemoFacebookPage[] = [
  {
    pageId: "page_securevision_blr",
    name: "SecureVision CCTV Solutions",
    category: "Security System",
    followers: 1280,
  },
  {
    pageId: "page_securevision_amc",
    name: "SecureVision AMC & Maintenance",
    category: "Home Service",
    followers: 420,
  },
  {
    pageId: "page_securehome_bengaluru",
    name: "SecureHome Bengaluru",
    category: "Local Business",
    followers: 890,
  },
];

export const RELATED_PAGE_SEEDS = [
  {
    name: "Bengaluru Apartment Owners Federation",
    category: "Association",
    reason: "Associations often need common-area CCTV upgrades and can introduce you to society managers.",
    url: "https://www.facebook.com/search/top?q=bengaluru%20apartment%20owners",
  },
  {
    name: "CREDAI Bengaluru",
    category: "Builders",
    reason: "Builder / developer projects are high-value CCTV opportunities for new construction.",
    url: "https://www.facebook.com/search/top?q=credai%20bengaluru",
  },
  {
    name: "Hikvision India",
    category: "Camera brand",
    reason: "Brand pages are useful for product updates and co-marketing mentions (text + link only).",
    url: "https://www.facebook.com/search/top?q=hikvision%20india",
  },
  {
    name: "Whitefield Community Forum",
    category: "Local group",
    reason: "Local area pages drive residential enquiries in your service radius.",
    url: "https://www.facebook.com/search/top?q=whitefield%20community",
  },
  {
    name: "Bengaluru Electrical Contractors Network",
    category: "Supplier / partner",
    reason: "Electrical contractors often refer CCTV installs — good relationship pages to follow manually.",
    url: "https://www.facebook.com/search/top?q=bengaluru%20electrical%20contractors",
  },
];

export function defaultHashtags(city = "Bengaluru", area?: string) {
  const tags = ["#CCTV", "#HomeSecurity", `#${city.replace(/\s+/g, "")}Safety`, "#SecureVision"];
  if (area) tags.push(`#${area.replace(/\s+/g, "")}`);
  return tags;
}

export const CALENDAR_THEMES = [
  { dayOffset: 0, theme: "Why apartments need CCTV in common areas", occasion: "Awareness" },
  { dayOffset: 1, theme: "Free site inspection offer this week", occasion: "Offer" },
  { dayOffset: 2, theme: "Indoor vs outdoor camera checklist", occasion: "Education" },
  { dayOffset: 3, theme: "Customer story: shop theft prevented", occasion: "Social proof" },
  { dayOffset: 4, theme: "AMC reminder — annual camera health check", occasion: "Retention" },
  { dayOffset: 5, theme: "Warehouse perimeter camera tips", occasion: "B2B" },
  { dayOffset: 6, theme: "Weekend booking slots for site visits", occasion: "CTA" },
];
