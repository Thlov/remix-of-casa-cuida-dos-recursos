export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
      <rect width="64" height="64" rx="16" fill="var(--background)" />
      <path
        d="M12 30 32 13l20 17v20a3 3 0 0 1-3 3H15a3 3 0 0 1-3-3Z"
        fill="none"
        stroke="var(--brand)"
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <path d="M32 28c4.5 5.2 7 8.7 7 12a7 7 0 0 1-14 0c0-3.3 2.5-6.8 7-12Z" fill="var(--aqua)" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="flex items-center gap-2">
      <LogoMark />
      <span className="font-display text-lg font-semibold tracking-tight">
        Nexo<span className="text-brand">Casa</span>
      </span>
    </span>
  );
}
