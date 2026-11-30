export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
      <path
        d="M12 30 32 13l20 17v20a3 3 0 0 1-3 3H15a3 3 0 0 1-3-3Z"
        fill="none"
        stroke="var(--brand)"
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <path
        d="M32 22c6 7 9.5 11.8 9.5 16.2a9.5 9.5 0 0 1-19 0C22.5 33.8 26 29 32 22Z"
        fill="var(--aqua)"
      />
    </svg>
  );
}

export function Logo({ size = 32 }: { size?: number }) {
  return (
    <span className="flex items-center gap-2">
      <LogoMark size={size} />
      <span className="font-display text-lg font-semibold tracking-tight">
        Nexo<span className="text-brand">Casa</span>
      </span>
    </span>
  );
}
