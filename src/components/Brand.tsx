export function BrandMark({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden>
      <rect x="1" y="1" width="30" height="30" rx="8" fill="#2F6BFF" />
      <path d="M13 9.5 7.5 16 13 22.5" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M19 9.5 24.5 16 19 22.5" stroke="#fff" strokeOpacity=".55" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M1 25.5h30" stroke="#E5383B" strokeWidth="2" strokeOpacity=".9" />
    </svg>
  );
}
export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <BrandMark />
      <span className="font-display text-[22px] font-bold uppercase leading-none tracking-[0.12em] text-white">
        Code<span className="text-brand-soft">Geeks</span>
      </span>
    </span>
  );
}
export function Flag({ kind = "green", className = "" }: { kind?: "green" | "yellow" | "chequered" | "red"; className?: string }) {
  if (kind === "chequered")
    return (
      <svg className={className} width="16" height="16" viewBox="0 0 16 16" aria-hidden>
        <path d="M2 1v14" stroke="#9a9aa3" strokeWidth="1.4" strokeLinecap="round" />
        <g>
          {Array.from({ length: 12 }).map((_, i) => {
            const x = 3 + (i % 4) * 3, y = 2 + Math.floor(i / 4) * 3;
            return <rect key={i} x={x} y={y} width="3" height="3" fill={(i + Math.floor(i / 4)) % 2 ? "#0b0b0d" : "#f1f1f3"} />;
          })}
        </g>
        <rect x="3" y="2" width="12" height="9" fill="none" stroke="#3a3a42" strokeWidth=".6" />
      </svg>
    );
  const c = kind === "green" ? "#3DD68C" : kind === "yellow" ? "#E8B931" : "#E5383B";
  return (
    <svg className={className} width="14" height="14" viewBox="0 0 16 16" aria-hidden>
      <path d="M3 1v14" stroke="#9a9aa3" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M3.7 2.5c2.6-1.4 4 1.4 6.6 0 1.1-.6 2.3-.6 3.2 0v6.2c-.9-.6-2.1-.6-3.2 0-2.6 1.4-4-1.4-6.6 0z" fill={c} />
    </svg>
  );
}
