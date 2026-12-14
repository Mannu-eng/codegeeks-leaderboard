import { Wordmark } from "./Brand";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-edge">
      <div className="chequer" />
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between">
        <div>
          <Wordmark />
          <p className="mt-3 max-w-md text-sm text-zinc-500">Community Partner Championship. Only verified registrations score — every registration counts, every point matters.</p>
        </div>
        <div className="card flex items-center gap-4 px-5 py-4">
          <div className="grid h-10 w-10 place-items-center rounded-lg border border-brand/40 bg-brand/10 font-display text-xl font-bold text-brand-soft">CZ</div>
          <div>
            <p className="eyebrow !text-[11px]">Presented with</p>
            <p className="font-display text-xl font-bold uppercase tracking-[0.14em] text-white">CodeZen</p>
            <p className="text-xs text-zinc-500">CodeGeeks’ flagship hackathon</p>
          </div>
        </div>
      </div>
      <div className="border-t border-edge/60 py-4 text-center text-xs text-zinc-600">© {new Date().getFullYear()} CodeGeeks · All times shown in IST unless configured otherwise</div>
    </footer>
  );
}
