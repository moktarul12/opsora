"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Copy, Trash2, Megaphone, Mail, Pencil } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { deleteFlyerAction, duplicateFlyerAction } from "@/lib/actions/flyer-actions";

export function FlyerCardActions({ id, title }: { id: string; title: string }) {
  const [confirm, setConfirm] = useState(false);
  const [pending, start] = useTransition();

  const item =
    "inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-xs text-white/60 transition hover:bg-white/8 hover:text-white";

  return (
    <>
      <div className="flex flex-wrap items-center gap-0.5">
        <Link href={`/studio/${id}`} className={item}>
          <Pencil size={12} /> Edit
        </Link>
        <Link href={`/studio/${id}?tab=promote`} className={item}>
          <Megaphone size={12} /> Promote
        </Link>
        <Link href={`/email?flyer=${id}`} className={item}>
          <Mail size={12} /> Email
        </Link>
        <form action={duplicateFlyerAction}>
          <input type="hidden" name="id" value={id} />
          <button type="submit" className={item} title="Duplicate">
            <Copy size={12} />
          </button>
        </form>
        <button type="button" className={item} onClick={() => setConfirm(true)} title="Delete">
          <Trash2 size={12} />
        </button>
      </div>
      <Modal
        open={confirm}
        onClose={() => setConfirm(false)}
        title="Delete this flyer?"
        description={`"${title}" will be removed from your library. Posts already drafted from it keep their text.`}
        size="sm"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setConfirm(false)}>
              Keep it
            </Button>
            <Button
              variant="danger"
              disabled={pending}
              onClick={() =>
                start(async () => {
                  const fd = new FormData();
                  fd.set("id", id);
                  await deleteFlyerAction(fd);
                  setConfirm(false);
                })
              }
            >
              {pending ? "Deleting…" : "Delete flyer"}
            </Button>
          </div>
        }
      >
        <p className="text-sm text-white/60">You can always design a new one from the studio in under a minute.</p>
      </Modal>
    </>
  );
}
