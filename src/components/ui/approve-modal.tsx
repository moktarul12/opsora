"use client";

import { useState, useTransition } from "react";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";

export function ApproveModal({
  title,
  caption,
  meta,
  onApproveNow,
  onSchedule,
  onReject,
  simulated,
}: {
  title: string;
  caption: string;
  meta?: string;
  onApproveNow: () => Promise<void>;
  onSchedule?: () => Promise<void>;
  onReject?: () => Promise<void>;
  simulated?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [draft, setDraft] = useState(caption);

  return (
    <>
      <Button type="button" size="sm" onClick={() => setOpen(true)}>
        Review
      </Button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={title}
        description="Read the draft, edit if needed, then approve. Nothing sends without this step."
        size="lg"
        footer={
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              disabled={pending}
              onClick={() =>
                startTransition(async () => {
                  await onApproveNow();
                  setOpen(false);
                })
              }
            >
              {pending ? "Working…" : simulated ? "Approve (simulate publish)" : "Approve & publish"}
            </Button>
            {onSchedule && (
              <Button
                type="button"
                variant="secondary"
                disabled={pending}
                onClick={() =>
                  startTransition(async () => {
                    await onSchedule();
                    setOpen(false);
                  })
                }
              >
                Schedule
              </Button>
            )}
            {onReject && (
              <Button
                type="button"
                variant="ghost"
                disabled={pending}
                onClick={() =>
                  startTransition(async () => {
                    await onReject();
                    setOpen(false);
                  })
                }
              >
                Reject
              </Button>
            )}
          </div>
        }
      >
        <div className="space-y-3">
          {simulated && <Badge tone="signal">Demo simulation — no provider API call</Badge>}
          {meta && <p className="text-xs text-white/45">{meta}</p>}
          <Textarea value={draft} onChange={(e) => setDraft(e.target.value)} rows={10} />
          <p className="text-xs text-white/40">
            Tip: keep offers as editable text. Visual briefs stay separate from the caption.
          </p>
        </div>
      </Modal>
    </>
  );
}
