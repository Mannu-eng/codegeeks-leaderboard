"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

export async function call(method: string, url: string, body?: unknown) {
  const r = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || `Request failed (${r.status})`);
  return j;
}

export function useRun() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  async function run<T>(fn: () => Promise<T>, success = "Saved", refresh = true): Promise<T | undefined> {
    setBusy(true); setError(null); setOk(null);
    try {
      const r = await fn();
      setOk(success);
      if (refresh) router.refresh();
      return r;
    } catch (e: any) { setError(e.message || "Something went wrong"); }
    finally { setBusy(false); }
  }
  return { busy, error, ok, run, setError, setOk };
}

export function Notice({ error, ok }: { error?: string | null; ok?: string | null }) {
  if (!error && !ok) return null;
  return (
    <p role={error ? "alert" : "status"} className={`rounded-lg border px-3 py-2 text-sm ${error ? "border-apex/40 bg-apex/10 text-apex-soft" : "border-go/30 bg-go/10 text-go"}`}>{error ?? ok}</p>
  );
}

/** Reads an image file and returns a data URL; rasters are downscaled to ≤256px to stay well under the 300 KB limit. */
export async function fileToLogo(file: File): Promise<string> {
  if (!/^image\/(png|jpeg|webp|svg\+xml)$/.test(file.type)) throw new Error("Logo must be a PNG, JPG, WebP or SVG image");
  if (file.size > 4 * 1024 * 1024) throw new Error("Image is too large");
  const url: string = await new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result as string); fr.onerror = () => rej(new Error("Could not read file")); fr.readAsDataURL(file); });
  if (file.type === "image/svg+xml") { if (file.size > 300 * 1024) throw new Error("SVG must be 300 KB or smaller"); return url; }
  const img = await new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error("Could not decode image")); i.src = url; });
  const scale = Math.min(1, 256 / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL("image/png");
}
