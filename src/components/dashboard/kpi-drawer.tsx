"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatInr } from "@/lib/utils";
import { stageLabel } from "@/lib/dashboard";

export type KpiId = "leads" | "pipeline" | "inbox" | "posts";

export type LeadRow = {
  id: string;
  companyName: string;
  contactName: string | null;
  score: number;
  status: string;
  city: string | null;
  source: string | null;
};

export type OppRow = {
  id: string;
  title: string;
  valueInr: number;
  stage: string;
  probability: number;
};

export type MsgRow = {
  id: string;
  channel: string;
  fromName: string | null;
  subject: string | null;
  preview: string;
  status: string;
};

export type PostRow = {
  id: string;
  platform: string;
  caption: string;
  status: string;
  scheduledFor: string | null;
};

export type KpiPayload = {
  leads: LeadRow[];
  opportunities: OppRow[];
  messages: MsgRow[];
  posts: PostRow[];
  leadTotal: number;
  pipelineTotal: number;
  inboxTotal: number;
  postsTotal: number;
};

const META: Record<
  KpiId,
  { title: string; description: string; href: string; cta: string }
> = {
  leads: {
    title: "Leads",
    description: "Highest-scoring people and companies in your CRM right now.",
    href: "/leads",
    cta: "Open Lead Centre",
  },
  pipeline: {
    title: "Pipeline",
    description: "Open opportunities ranked by value. Click through to work them.",
    href: "/leads",
    cta: "Work the pipeline",
  },
  inbox: {
    title: "Inbox needing you",
    description: "Unread messages and drafts waiting for your reply approval.",
    href: "/inbox",
    cta: "Open inbox",
  },
  posts: {
    title: "Posts to approve",
    description: "Social drafts Opsora prepared. Nothing goes live until you say so.",
    href: "/social",
    cta: "Review Social HQ",
  },
};

export function KpiDrawer({
  open,
  onClose,
  kpi,
  data,
}: {
  open: boolean;
  onClose: () => void;
  kpi: KpiId | null;
  data: KpiPayload;
}) {
  if (!kpi) return null;
  const meta = META[kpi];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={meta.title}
      description={meta.description}
      size="lg"
      footer={
        <div className="flex justify-end">
          <Link href={meta.href} onClick={onClose}>
            <Button>
              {meta.cta} <ArrowUpRight size={14} />
            </Button>
          </Link>
        </div>
      }
    >
      {kpi === "leads" && (
        <div className="space-y-1">
          <p className="mb-3 text-xs text-white/45">{data.leadTotal} total · showing top {data.leads.length}</p>
          {data.leads.map((l) => (
            <div key={l.id} className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-black/20 px-3 py-2.5">
              <div className="min-w-0">
                <div className="truncate text-sm font-medium">{l.companyName}</div>
                <div className="truncate text-[11px] text-white/45">
                  {[l.contactName, l.city, l.source].filter(Boolean).join(" · ") || "—"}
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Badge tone={l.score >= 70 ? "signal" : "default"}>{l.score}</Badge>
                <Badge tone="steel">{l.status}</Badge>
              </div>
            </div>
          ))}
          {data.leads.length === 0 && <Empty>No leads yet.</Empty>}
        </div>
      )}

      {kpi === "pipeline" && (
        <div className="space-y-1">
          <p className="mb-3 text-xs text-white/45">{formatInr(data.pipelineTotal)} open · {data.opportunities.length} deals</p>
          {data.opportunities.map((o) => (
            <div key={o.id} className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-black/20 px-3 py-2.5">
              <div className="min-w-0">
                <div className="truncate text-sm font-medium">{o.title}</div>
                <div className="text-[11px] text-white/45">{stageLabel(o.stage)} · {o.probability}% likely</div>
              </div>
              <div className="shrink-0 font-display text-base text-[var(--signal)]">{formatInr(o.valueInr)}</div>
            </div>
          ))}
          {data.opportunities.length === 0 && <Empty>No open opportunities.</Empty>}
        </div>
      )}

      {kpi === "inbox" && (
        <div className="space-y-1">
          <p className="mb-3 text-xs text-white/45">{data.inboxTotal} needing attention</p>
          {data.messages.map((m) => (
            <div key={m.id} className="rounded-xl border border-white/[0.06] bg-black/20 px-3 py-2.5">
              <div className="flex items-center gap-2">
                <Badge tone="steel">{m.channel}</Badge>
                <Badge>{m.status}</Badge>
                <span className="truncate text-sm font-medium">{m.fromName || "Unknown"}</span>
              </div>
              {m.subject && <div className="mt-1 text-xs text-white/70">{m.subject}</div>}
              <p className="mt-1 line-clamp-2 text-[11px] text-white/45">{m.preview}</p>
            </div>
          ))}
          {data.messages.length === 0 && <Empty>Inbox is clear.</Empty>}
        </div>
      )}

      {kpi === "posts" && (
        <div className="space-y-1">
          <p className="mb-3 text-xs text-white/45">{data.postsTotal} waiting for approval</p>
          {data.posts.map((p) => (
            <div key={p.id} className="rounded-xl border border-white/[0.06] bg-black/20 px-3 py-2.5">
              <div className="flex items-center gap-2">
                <Badge tone="steel">{p.platform}</Badge>
                <Badge tone="signal">{p.status}</Badge>
                {p.scheduledFor && <span className="text-[10px] text-white/40">{p.scheduledFor}</span>}
              </div>
              <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-white/65">{p.caption}</p>
            </div>
          ))}
          {data.posts.length === 0 && <Empty>No posts waiting.</Empty>}
        </div>
      )}
    </Modal>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="rounded-xl border border-dashed border-white/10 px-4 py-8 text-center text-sm text-white/45">{children}</p>;
}
