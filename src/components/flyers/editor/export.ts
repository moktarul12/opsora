import { renderFlyerSvg } from "@/lib/flyers/render";
import { FORMATS, type FlyerSpec } from "@/lib/flyers/types";

export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function fileSlug(title: string) {
  return title.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").toLowerCase() || "flyer";
}

/** Rasterise in the browser so the PNG matches what is on screen, including unsaved edits. */
export async function flyerPngBlob(spec: FlyerSpec, scale = 1): Promise<Blob> {
  const { w, h } = FORMATS[spec.format];
  const svg = renderFlyerSvg(spec);
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }));
  try {
    const img = new Image();
    img.decoding = "sync";
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("Could not draw the flyer"));
      img.src = url;
    });
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas unavailable");
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Export failed"))), "image/png")
    );
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function flyerSvgBlob(spec: FlyerSpec) {
  return new Blob([renderFlyerSvg(spec)], { type: "image/svg+xml;charset=utf-8" });
}

export function printFlyer(spec: FlyerSpec) {
  const { w, h } = FORMATS[spec.format];
  const svg = renderFlyerSvg(spec);
  const win = window.open("", "_blank", "width=900,height=1000");
  if (!win) return false;
  const landscape = w > h;
  win.document.write(
    `<!doctype html><html><head><title>Print flyer</title><style>
      @page { size: ${spec.format === "a4" ? "A4" : "auto"} ${landscape ? "landscape" : "portrait"}; margin: 0 }
      html,body{margin:0;background:#fff}
      svg{display:block;width:100%;height:auto;max-height:100vh}
    </style></head><body>${svg}<script>window.onload=function(){setTimeout(function(){window.print()},250)}<\/script></body></html>`
  );
  win.document.close();
  return true;
}

/** Downscale an uploaded logo so it stays small enough to store and embed in flyers. */
export async function fileToLogoDataUrl(file: File, max = 320): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("Please choose an image file");
  if (file.size > 5 * 1024 * 1024) throw new Error("Image is over 5 MB");
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(new Error("Could not read file"));
    r.readAsDataURL(file);
  });
  if (file.type === "image/svg+xml") return dataUrl.length < 600_000 ? dataUrl : Promise.reject(new Error("SVG is too large"));
  const img = new Image();
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error("Could not open image"));
    img.src = dataUrl;
  });
  const ratio = Math.min(1, max / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(img.width * ratio));
  canvas.height = Math.max(1, Math.round(img.height * ratio));
  canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/png");
}
