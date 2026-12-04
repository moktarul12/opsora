import { renderFlyerSvg } from "@/lib/flyers/render";
import { FORMATS, type FlyerSpec } from "@/lib/flyers/types";
import { cn } from "@/lib/utils";

/**
 * Renders the exact SVG that is exported, so thumbnails, editor and email never disagree.
 * Pass `box` to fit inside a bounding box (px) while keeping the flyer's ratio; otherwise it fills its parent's width.
 */
export function FlyerPreview({
  spec,
  className,
  label,
  box,
}: {
  spec: FlyerSpec;
  className?: string;
  label?: string;
  box?: { w: number; h: number };
}) {
  const { w, h } = FORMATS[spec.format];
  let style: React.CSSProperties = { aspectRatio: `${w} / ${h}` };
  if (box) {
    const scale = Math.min(box.w / w, box.h / h);
    style = { width: Math.round(w * scale), height: Math.round(h * scale) };
  }
  return (
    <div
      role="img"
      aria-label={label ?? spec.headline.replace(/\*/g, "")}
      className={cn("overflow-hidden bg-white [&>svg]:block [&>svg]:h-full [&>svg]:w-full", className)}
      style={style}
      dangerouslySetInnerHTML={{ __html: renderFlyerSvg(spec) }}
    />
  );
}
