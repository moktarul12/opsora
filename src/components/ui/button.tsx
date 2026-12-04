import { cn } from "@/lib/utils";
import { ButtonHTMLAttributes } from "react";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
};

export function Button({
  className,
  variant = "primary",
  size = "md",
  ...props
}: Props) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-md font-medium transition duration-200 disabled:opacity-50",
        variant === "primary" &&
          "bg-[var(--signal)] text-[var(--ink)] hover:brightness-110 shadow-[0_0_0_1px_rgba(196,163,90,0.35)]",
        variant === "secondary" &&
          "bg-white/5 text-[var(--fog)] border border-white/10 hover:bg-white/10",
        variant === "ghost" && "text-[var(--fog)] hover:bg-white/5",
        variant === "danger" && "bg-red-500/15 text-red-200 border border-red-500/30",
        size === "sm" && "px-3 py-1.5 text-sm",
        size === "md" && "px-4 py-2 text-sm",
        size === "lg" && "px-6 py-3 text-base",
        className
      )}
      {...props}
    />
  );
}
