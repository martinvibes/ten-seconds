// The mark: a stopwatch face on an aqua tile. The solid wedge is ten seconds of
// a sixty-second dial, from twelve o'clock to two. Reads at 16 px.

export function LogoMark({ title }: { title?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden={title ? undefined : true} role={title ? "img" : undefined}>
      {title ? <title>{title}</title> : null}
      <defs>
        <linearGradient id="ts-tile" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#2ff0d2" />
          <stop offset="1" stopColor="#3aa8ff" />
        </linearGradient>
      </defs>
      <rect width="24" height="24" rx="6.6" fill="url(#ts-tile)" />
      <circle cx="12" cy="12.4" r="6.9" stroke="#04161d" strokeWidth="2" />
      <path d="M12 12.4V7.6a4.8 4.8 0 0 1 4.157 2.4Z" fill="#04161d" />
      <rect x="10.4" y="2.6" width="3.2" height="1.9" rx="0.9" fill="#04161d" />
    </svg>
  );
}

export function ArrowRight() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M3 8h9.5M8.5 4l4 4-4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
