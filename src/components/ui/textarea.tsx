import { cn } from "@/lib/utils";
import { TextareaHTMLAttributes } from "react";

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        "w-full rounded-md border border-white/10 bg-[var(--panel)] px-3 py-2 text-sm text-[var(--fog)] placeholder:text-white/35 outline-none focus:border-[var(--signal)]/60 focus:ring-1 focus:ring-[var(--signal)]/40 min-h-28",
        className
      )}
      {...props}
    />
  );
}
