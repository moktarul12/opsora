import type { AgentKey } from "@/lib/agents";

export function demoCompletion(agent: AgentKey, prompt: string, businessName: string) {
  const lower = prompt.toLowerCase();

  if (agent === "business_manager" || lower.includes("today") || lower.includes("plan")) {
    return {
      text: `Good morning. Here is ${businessName}'s growth plan for today:

1. Follow up with 8 AMC customers whose annual maintenance is due this week — high conversion probability.
2. Publish the apartment CCTV awareness Instagram post waiting in Marketing Studio.
3. Reply to the quotation request from TechPark Solutions (16 cameras) — draft is ready in Inbox.
4. Review 12 newly scored apartment association leads in Whitefield and Electronic City.
5. Approve the New Year maintenance campaign flyer before 2 PM for weekend reach.

Focus on site inspections booked — that is your leading indicator for closed deals.`,
      tokens: 180,
      costInr: 0,
    };
  }

  if (agent === "lead_generation" || lower.includes("lead")) {
    return {
      text: `I researched Bengaluru prospects for CCTV installation:

• Green Valley Apartments, Whitefield — Association upgrade for common areas. Score 88.
• Sunrise PG & Hostel, Koramangala — 24-room property, no cameras yet. Score 81.
• Metro Fresh Mart, Indiranagar — Newly renovated shopfront. Score 76.
• Apex Warehousing, Peenya — Inventory theft concerns. Score 84.
• Little Stars Pre-school, HSR Layout — Parent safety push. Score 79.

Recommended next step: personalize outreach for the top 3 and queue follow-ups in 48 hours.`,
      tokens: 160,
      costInr: 0,
    };
  }

  if (agent === "marketing" || lower.includes("post") || lower.includes("flyer") || lower.includes("campaign")) {
    return {
      text: `Campaign draft — "See Everything. Worry Less."

Instagram caption:
Your apartment deserves eyes that never sleep. ${businessName} designs CCTV systems for Bengaluru homes, shops, and societies — with free site inspection this week.

Hashtags: #BengaluruSafety #CCTVInstallation #SecureHome #ApartmentSecurity #OpsoraGrowth

Flyer offer: Free CCTV site inspection + 10% off AMC renewals booked before month-end.
Adaptations ready for Facebook, WhatsApp status, and email banner.`,
      tokens: 140,
      costInr: 0,
    };
  }

  if (agent === "email" || lower.includes("reply") || lower.includes("email")) {
    return {
      text: `Draft reply:

Thank you for contacting ${businessName}. To prepare an accurate quotation for your 16-camera requirement, could you share:
1) Office location in Bengaluru
2) Indoor, outdoor, or both
3) Preferred recording retention (7 / 15 / 30 days)
4) Whether you need remote mobile viewing

We can schedule a free site inspection within 48 hours. Looking forward to securing your premises.`,
      tokens: 120,
      costInr: 0,
    };
  }

  if (agent === "sales") {
    return {
      text: `Sales coaching for this opportunity:
Lead is warm — they already specified camera count. Ask for floor plan or site photos, propose a mid-tier IP package with NVR, and offer same-week installation slots. Bundle AMC at 12% of hardware to lift lifetime value.`,
      tokens: 90,
      costInr: 0,
    };
  }

  return {
    text: `${businessName} AI (${agent}) processed your request:\n\n"${prompt.slice(0, 280)}"\n\nIn demo mode I prepare safe drafts only. Connect an LLM provider in Settings for live generation.`,
    tokens: 60,
    costInr: 0,
  };
}
