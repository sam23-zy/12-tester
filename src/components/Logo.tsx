/** Four dots in a diamond, like a controller's face buttons. Colors match the categories. */
export function LogoMark({ className = "size-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <circle cx="16" cy="6.5" r="5" fill="#12a150" />
      <circle cx="25.5" cy="16" r="5" fill="#e5484d" />
      <circle cx="16" cy="25.5" r="5" fill="#1f6feb" />
      <circle cx="6.5" cy="16" r="5" fill="#ffd23f" />
    </svg>
  );
}
