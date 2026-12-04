export const AGENTS = [
  {
    key: "business_manager",
    name: "Business Manager",
    role: "Daily plans, priorities, and agent coordination",
    icon: "Compass",
  },
  {
    key: "lead_generation",
    name: "Lead Generation",
    role: "Finds apartments, shops, and warehouses that need CCTV",
    icon: "Radar",
  },
  {
    key: "sales",
    name: "Sales",
    role: "Qualifies enquiries and drafts proposals",
    icon: "Handshake",
  },
  {
    key: "marketing",
    name: "Marketing",
    role: "Campaigns, captions, and festival calendars",
    icon: "Megaphone",
  },
  {
    key: "graphic_designer",
    name: "Graphic Designer",
    role: "Flyers, banners, and social creatives",
    icon: "Palette",
  },
  {
    key: "email",
    name: "Email",
    role: "Classifies inbox and drafts replies",
    icon: "Mail",
  },
  {
    key: "social_media",
    name: "Social Media",
    role: "Schedules posts and spots lead comments",
    icon: "Share2",
  },
  {
    key: "customer_support",
    name: "Customer Support",
    role: "FAQs, tickets, and AMC troubleshooting",
    icon: "LifeBuoy",
  },
  {
    key: "voice",
    name: "Voice",
    role: "Inbound calls and inspection booking — Phase 2",
    icon: "Phone",
    phase2: true,
  },
  {
    key: "analytics",
    name: "Analytics",
    role: "Pipeline, conversions, and AI cost ledger",
    icon: "BarChart3",
  },
] as const;

export type AgentKey = (typeof AGENTS)[number]["key"];

export const LLM_PROVIDERS = [
  {
    id: "openai",
    name: "OpenAI",
    models: ["gpt-4o", "gpt-4o-mini", "gpt-4.1"],
    description: "Primary reasoning, writing, and image generation",
  },
  {
    id: "anthropic",
    name: "Anthropic Claude",
    models: ["claude-sonnet-4-5", "claude-haiku-4-5"],
    description: "Long-context planning and document analysis",
  },
  {
    id: "google",
    name: "Google Gemini",
    models: ["gemini-2.0-flash", "gemini-1.5-pro"],
    description: "Fast multimodal drafts and research",
  },
  {
    id: "groq",
    name: "Groq",
    models: ["llama-3.3-70b-versatile", "mixtral-8x7b-32768"],
    description: "Ultra-fast open models for drafts",
  },
  {
    id: "openrouter",
    name: "OpenRouter",
    models: ["openrouter/auto", "anthropic/claude-sonnet-4"],
    description: "One key for many frontier models",
  },
] as const;

export const CHANNELS = [
  { id: "gmail", name: "Gmail", category: "email" },
  { id: "outlook", name: "Outlook", category: "email" },
  { id: "facebook", name: "Facebook", category: "social" },
  { id: "instagram", name: "Instagram", category: "social" },
  { id: "linkedin", name: "LinkedIn", category: "social" },
  { id: "google_business", name: "Google Business Profile", category: "presence" },
  { id: "whatsapp", name: "WhatsApp Business", category: "messaging", phase2: true },
] as const;
