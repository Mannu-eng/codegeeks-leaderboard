"use client";
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="card mx-auto max-w-lg px-6 py-14 text-center">
      <p className="eyebrow mb-2 !text-apex-soft">Red flag</p>
      <h1 className="h-display text-4xl">Session interrupted</h1>
      <p className="mt-3 text-sm text-zinc-400">We couldn’t load the latest standings. This is usually temporary.</p>
      {error.digest && <p className="num mt-2 text-xs text-zinc-600">ref {error.digest}</p>}
      <button onClick={reset} className="btn btn-primary mt-6">Try again</button>
    </div>
  );
}
