"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

/** Near-real-time updates: re-fetches server data every `seconds` while the tab is visible. */
export function LiveRefresh({ seconds = 30 }: { seconds?: number }) {
  const router = useRouter();
  const [last, setLast] = useState<Date | null>(null);
  useEffect(() => {
    setLast(new Date());
    const tick = () => { if (document.visibilityState === "visible") { router.refresh(); setLast(new Date()); } };
    const id = setInterval(tick, seconds * 1000);
    document.addEventListener("visibilitychange", tick);
    return () => { clearInterval(id); document.removeEventListener("visibilitychange", tick); };
  }, [router, seconds]);
  return (
    <span className="inline-flex items-center gap-2 text-xs text-zinc-500" aria-live="off">
      <span className="live-dot" />Live · updated {last ? last.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit" }) : "…"}
    </span>
  );
}
