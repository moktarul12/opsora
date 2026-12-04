import { prisma } from "@/lib/db";
import { AGENTS } from "@/lib/agents";

const CCTV_SERVICES = [
  { name: "CCTV Installation", description: "End-to-end camera installation for homes and businesses", priceFrom: 15000, category: "installation" },
  { name: "IP Camera Systems", description: "HD IP cameras with remote mobile viewing", priceFrom: 25000, category: "products" },
  { name: "Video Door Phone", description: "Apartment and villa door entry systems", priceFrom: 8000, category: "products" },
  { name: "AMC & Maintenance", description: "Annual maintenance contracts and camera servicing", priceFrom: 4999, category: "service" },
  { name: "Site Inspection", description: "Free on-site security assessment", priceFrom: 0, category: "service" },
];

const LEAD_SEEDS = [
  { companyName: "Green Valley Apartments", contactName: "Ravi Menon", email: "association@greenvalley.example", category: "apartment", city: "Whitefield", score: 88, status: "QUALIFIED" as const, fitReason: "Common-area CCTV upgrade after recent theft reports" },
  { companyName: "Sunrise PG & Hostel", contactName: "Ananya Rao", email: "admin@sunrisepg.example", category: "hostel", city: "Koramangala", score: 81, status: "NEW" as const, fitReason: "24 rooms, no cameras installed yet" },
  { companyName: "Metro Fresh Mart", contactName: "Imran Sheikh", phone: "+91 98000 11122", category: "shop", city: "Indiranagar", score: 76, status: "CONTACTED" as const, fitReason: "Newly renovated shopfront needs coverage" },
  { companyName: "Apex Warehousing", contactName: "Suresh Nair", email: "ops@apexwh.example", category: "warehouse", city: "Peenya", score: 84, status: "QUALIFIED" as const, fitReason: "Inventory shrinkage — outdoor perimeter cameras" },
  { companyName: "Little Stars Pre-school", contactName: "Priya Desai", email: "principal@littlestars.example", category: "school", city: "HSR Layout", score: 79, status: "NEW" as const, fitReason: "Parent safety requirements for campus" },
  { companyName: "Orchid Clinics", contactName: "Dr. Mehta", email: "admin@orchidclinic.example", category: "clinic", city: "Jayanagar", score: 72, status: "NURTURE" as const, fitReason: "Reception and pharmacy monitoring" },
  { companyName: "TechPark Solutions", contactName: "Karthik Iyer", email: "facilities@techpark.example", category: "office", city: "Electronic City", score: 91, status: "QUOTATION" as const, fitReason: "16-camera office fit-out quotation requested" },
  { companyName: "Lakeview Residency", contactName: "Association Desk", email: "mgmt@lakeview.example", category: "apartment", city: "Hebbal", score: 70, status: "NEW" as const, fitReason: "Gate and parking CCTV refresh" },
];

export async function seedOrganizationDemo(organizationId: string, businessName = "SecureVision CCTV Solutions") {
  const existing = await prisma.lead.count({ where: { organizationId } });
  if (existing > 0) return { seeded: false };

  await prisma.businessProfile.upsert({
    where: { organizationId },
    create: {
      organizationId,
      legalName: businessName,
      tagline: "Eyes that never sleep",
      description:
        "SecureVision installs and maintains CCTV, IP cameras, video door phones and AMC plans for homes, apartments, shops, offices and warehouses across Bengaluru.",
      industry: "cctv_security",
      city: "Bengaluru",
      serviceAreas: JSON.stringify(["Whitefield", "HSR Layout", "Koramangala", "Electronic City", "Peenya", "Indiranagar"]),
      phone: "+91 80 4123 4567",
      email: "hello@securevision.example",
      website: "securevision.example",
      address: "14, 2nd Cross, HSR Layout, Bengaluru 560102",
      hours: "Mon–Sat 9am–7pm",
      brandPrimary: "#C4A35A",
      brandSecondary: "#0B1C24",
      brandAccent: "#5B8FA8",
    },
    update: {},
  });

  await prisma.service.createMany({
    data: CCTV_SERVICES.map((s) => ({ ...s, organizationId })),
  });

  for (const agent of AGENTS) {
    await prisma.agentPreference.upsert({
      where: { organizationId_agentKey: { organizationId, agentKey: agent.key } },
      create: { organizationId, agentKey: agent.key, enabled: !("phase2" in agent && agent.phase2) },
      update: {},
    });
  }

  const channels = ["gmail", "facebook", "instagram", "linkedin", "google_business", "outlook", "whatsapp"];
  for (const provider of channels) {
    await prisma.integration.upsert({
      where: { organizationId_provider: { organizationId, provider } },
      create: {
        organizationId,
        provider,
        status: "DISCONNECTED",
        accountLabel: null,
        connectedAt: null,
        metadata: JSON.stringify({ mode: "disconnected" }),
      },
      update: {},
    });
  }

  const customers = await Promise.all(
    [
      { name: "Ravi Menon", companyName: "Green Valley Apartments", email: "association@greenvalley.example" },
      { name: "Karthik Iyer", companyName: "TechPark Solutions", email: "facilities@techpark.example" },
      { name: "Lakshmi Stores", companyName: "Lakshmi Stores", phone: "+91 98765 43210" },
    ].map((c) =>
      prisma.customer.create({
        data: { organizationId, ...c, address: "Bengaluru" },
      })
    )
  );

  const stagger = (i: number) => {
    const d = new Date();
    d.setHours(9 + (i % 8), (i * 11) % 60, 0, 0);
    d.setDate(d.getDate() - (i % 7));
    return d;
  };

  for (const [i, lead] of LEAD_SEEDS.entries()) {
    await prisma.lead.create({
      data: {
        organizationId,
        ...lead,
        source: "ai_discovery",
        outreachDraft: `Hi ${lead.contactName || "there"}, I'm reaching out from ${businessName}. We help Bengaluru ${lead.category}s stay secure with reliable CCTV. Would you be open to a free site inspection this week?`,
        customerId: i < 2 ? customers[i]?.id : undefined,
        createdAt: stagger(i),
      },
    });
  }

  // More synthetic leads for volume
  const categories = ["shop", "apartment", "warehouse", "restaurant", "office", "school"];
  const areas = ["Marathahalli", "BTM", "Yelahanka", "Banashankari", "MG Road", "Sarjapur"];
  for (let i = 0; i < 32; i++) {
    await prisma.lead.create({
      data: {
        organizationId,
        companyName: `${areas[i % areas.length]} ${categories[i % categories.length]} #${i + 1}`,
        contactName: `Contact ${i + 1}`,
        category: categories[i % categories.length],
        city: areas[i % areas.length],
        score: 55 + (i % 40),
        status: i % 5 === 0 ? "CONTACTED" : "NEW",
        source: "ai_discovery",
        fitReason: "Public listing matched CCTV service radius",
        createdAt: stagger(i + LEAD_SEEDS.length),
      },
    });
  }

  await prisma.opportunity.createMany({
    data: [
      { organizationId, title: "TechPark 16-camera install", valueInr: 185000, stage: "quotation", probability: 65, customerId: customers[1]?.id },
      { organizationId, title: "Green Valley common area upgrade", valueInr: 240000, stage: "negotiation", probability: 55, customerId: customers[0]?.id },
      { organizationId, title: "Lakshmi Stores retail pack", valueInr: 42000, stage: "won", probability: 100, customerId: customers[2]?.id },
      { organizationId, title: "Apex Warehousing perimeter", valueInr: 310000, stage: "qualification", probability: 35 },
    ],
  });

  const campaign = await prisma.campaign.create({
    data: {
      organizationId,
      title: "New Year CCTV Maintenance Offer",
      occasion: "New Year",
      brief: "Annual maintenance push for previous customers + free inspection for new apartments",
      status: "PENDING_APPROVAL",
      platforms: JSON.stringify(["instagram", "facebook", "whatsapp", "email"]),
    },
  });

  await prisma.socialPost.createMany({
    data: [
      {
        organizationId,
        campaignId: campaign.id,
        platform: "instagram",
        caption: "New year, clearer vision. Book your CCTV AMC before Jan 15 and get a free camera health check.",
        visualBrief: "Amber signal light over dark control-room grid, SecureVision logo bottom-left, offer badge as text overlay",
        hashtags: JSON.stringify(["#CCTV", "#Bengaluru", "#NewYearSecurity", "#SecureVision"]),
        status: "PENDING_APPROVAL",
        scheduledFor: new Date(Date.now() + 86400000),
      },
      {
        organizationId,
        platform: "facebook",
        caption: "Why every apartment needs CCTV in common areas — 3 risks owners overlook.",
        visualBrief: "Apartment lobby perspective with discreet dome camera highlight",
        hashtags: JSON.stringify(["#ApartmentSafety", "#BengaluruLiving"]),
        status: "DRAFT",
      },
      {
        organizationId,
        platform: "linkedin",
        caption: "Facility managers: a 16-camera IP system ROI checklist for mid-size offices in Electronic City.",
        visualBrief: "Clean B2B graphic with checklist icons",
        hashtags: JSON.stringify(["#FacilityManagement", "#WorkplaceSafety"]),
        status: "DRAFT",
      },
    ],
  });

  await prisma.message.createMany({
    data: [
      {
        organizationId,
        customerId: customers[1]?.id,
        channel: "EMAIL",
        direction: "inbound",
        fromLabel: "Karthik Iyer <facilities@techpark.example>",
        subject: "Quotation for 16 CCTV cameras",
        body: "We need 16 CCTV cameras for our new office. Please share the quotation. Prefer indoor + outdoor mix with 15-day retention.",
        intent: "QUOTATION",
        draftReply:
          "Thank you for contacting SecureVision. To prepare an accurate quotation, could you share the office location and confirm indoor/outdoor split? We can schedule a free site inspection within 48 hours.",
        status: "needs_reply",
        threadKey: "techpark-quote",
      },
      {
        organizationId,
        customerId: customers[2]?.id,
        channel: "WHATSAPP",
        direction: "inbound",
        fromLabel: "Lakshmi Stores",
        body: "My camera near the billing counter is not working since yesterday evening.",
        intent: "COMPLAINT",
        draftReply:
          "Sorry for the trouble. I've opened a support ticket. Is this the dome camera above billing? I can send a technician tomorrow between 11 AM–1 PM.",
        status: "needs_reply",
        threadKey: "lakshmi-support",
      },
      {
        organizationId,
        channel: "INSTAGRAM",
        direction: "inbound",
        fromLabel: "@homesafety_blr",
        body: "How much for 8 cameras for a 3BHK?",
        intent: "SALES",
        draftReply:
          "Thanks for asking! For a 3BHK we usually recommend 6–8 cameras. Could you share your area in Bengaluru? I can arrange a free site inspection.",
        status: "unread",
        threadKey: "ig-8cam",
      },
      {
        organizationId,
        channel: "EMAIL",
        direction: "inbound",
        fromLabel: "noreply@spam.example",
        subject: "Cheap cameras wholesale",
        body: "Buy bulk CCTV at impossible prices...",
        intent: "SPAM",
        status: "archived",
        threadKey: "spam-1",
      },
    ],
  });

  await prisma.task.createMany({
    data: [
      { organizationId, title: "Follow up with 8 AMC customers", detail: "Annual maintenance may be due — high priority", priority: "HIGH", agentKey: "sales", sortOrder: 1 },
      { organizationId, title: "Send apartment association email campaign", detail: "Target 35 associations in Bengaluru", priority: "HIGH", agentKey: "email", sortOrder: 2 },
      { organizationId, title: "Publish today's Instagram post", detail: "Topic: why every apartment needs CCTV", priority: "MEDIUM", agentKey: "social_media", sortOrder: 3 },
      { organizationId, title: "Prepare promotional flyer", detail: "Offer: free CCTV site inspection", priority: "MEDIUM", agentKey: "graphic_designer", sortOrder: 4 },
      { organizationId, title: "Respond to 3 pending enquiries", detail: "Two email, one website enquiry", priority: "URGENT", agentKey: "email", sortOrder: 5 },
    ],
  });

  await prisma.knowledgeDocument.createMany({
    data: [
      {
        organizationId,
        title: "Installation FAQ",
        kind: "faq",
        content: "Typical home install: 1–2 days. Office: 2–4 days. We provide free site inspection within Bengaluru service areas.",
      },
      {
        organizationId,
        title: "AMC Policy",
        kind: "policy",
        content: "AMC covers biannual cleaning, firmware checks, and priority troubleshooting. Excludes physical damage and third-party cabling faults.",
      },
    ],
  });

  await prisma.agentRun.createMany({
    data: [
      { organizationId, agentKey: "business_manager", status: "IDLE", summary: "Generated today's growth plan with 5 prioritized actions", tokensUsed: 180, costInr: 0 },
      { organizationId, agentKey: "lead_generation", status: "IDLE", summary: "Scored 40 Bengaluru prospects across apartments and warehouses", tokensUsed: 220, costInr: 0 },
      { organizationId, agentKey: "marketing", status: "WAITING_APPROVAL", summary: "New Year AMC campaign ready for owner approval", tokensUsed: 140, costInr: 0 },
    ],
  });

  await prisma.usageRecord.createMany({
    data: [
      { organizationId, kind: "agent:business_manager", units: 180, costInr: 0 },
      { organizationId, kind: "agent:lead_generation", units: 220, costInr: 0 },
      { organizationId, kind: "content:flyer_draft", units: 1, costInr: 0 },
    ],
  });

  await prisma.organization.update({
    where: { id: organizationId },
    data: { name: businessName, onboardingDone: true },
  });

  return { seeded: true };
}
