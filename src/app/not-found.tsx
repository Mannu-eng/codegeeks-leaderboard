import Link from "next/link";
export default function NotFound() {
  return (
    <div className="card mx-auto max-w-lg px-6 py-14 text-center">
      <p className="eyebrow mb-2">404</p>
      <h1 className="h-display text-4xl">Off the circuit</h1>
      <p className="mt-3 text-sm text-zinc-400">That page doesn’t exist.</p>
      <Link href="/" className="btn btn-primary mt-6">Back to the championship</Link>
    </div>
  );
}
