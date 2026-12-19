// The mark: a countdown ring drawn ten twelfths of the way round, with the
// accent dot where the time stops. Two tones, readable at 16 px.

export function LogoMark({ title }: { title?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden={title ? undefined : true} role={title ? "img" : undefined}>
      {title ? <title>{title}</title> : null}
      <path d="M12 3a9 9 0 1 1-7.794 4.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="4.206" cy="7.5" r="2.6" fill="var(--accent)" />
      <circle cx="12" cy="12" r="1.6" fill="currentColor" />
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
