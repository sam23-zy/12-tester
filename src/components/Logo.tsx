/** A game cartridge with lines of text on its label: game news. */
export function LogoMark({
  className = "size-8",
  mono = false,
  cutout,
}: {
  className?: string;
  /** One color (currentColor), with the label in `cutout` (the background color). */
  mono?: boolean;
  cutout?: string;
}) {
  const body = mono ? "currentColor" : "#2340f5";
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <path d="M8 3h15l4 4v15a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3z" fill={body} />
      <rect x="9" y="25" width="14" height="4" rx="1" fill={body} opacity={mono ? 0.7 : 1} />
      <rect x="9" y="8" width="14" height="11" rx="1.5" fill={mono ? (cutout ?? "#131a2b") : "#fff"} />
      <rect x="11.5" y="11" width="9" height="1.9" rx=".95" fill={body} />
      <rect x="11.5" y="14.6" width="6" height="1.9" rx=".95" fill={body} />
    </svg>
  );
}
