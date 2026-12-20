// The mark: a clock face with ten seconds cut out of it (twelve to two o'clock
// on a sixty-second dial), on an aqua tile. Two shapes, clean at 16 px.

export function LogoMark({ title }: { title?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden={title ? undefined : true} role={title ? "img" : undefined}>
      {title ? <title>{title}</title> : null}
      <defs>
        <linearGradient id="ts-tile" x1="0" y1="0" x2="24" y2="24" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#2ff0d2" />
          <stop offset="1" stopColor="#3aa8ff" />
        </linearGradient>
      </defs>
      <rect width="24" height="24" rx="7" fill="url(#ts-tile)" />
      <path d="M12 12 17.63 8.75A6.5 6.5 0 1 1 12 5.5Z" fill="#fff" />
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
