/**
 * The homepage's two motifs, drawn once and reused:
 *  - the jharokha, a pointed Mughal arch, as a clip path (`.arch` in globals.css) and as a gold hairline frame
 *  - a mehendi flourish: a paisley curl and a fine line either side of a small bud, drawn in on scroll
 */
const ARCH = "M0,1 L0,0.36 C0,0.17 0.2,0.08 0.38,0.045 C0.45,0.03 0.485,0.018 0.5,0 C0.515,0.018 0.55,0.03 0.62,0.045 C0.8,0.08 1,0.17 1,0.36 L1,1 Z";

/** the clip path every `.arch` element uses; render once per page */
export function ArchDefs() {
  return (
    <svg aria-hidden width="0" height="0" className="absolute">
      <defs><clipPath id="bp-arch" clipPathUnits="objectBoundingBox"><path d={ARCH} /></clipPath></defs>
    </svg>
  );
}

/** a gold hairline in the arch's outline, stretched to its box (place it absolutely, a little outside the picture) */
export function ArchFrame({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 1 1" preserveAspectRatio="none" className={`pointer-events-none absolute overflow-visible ${className}`}>
      <path d={ARCH} fill="none" stroke="currentColor" strokeWidth="1" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** the mehendi flourish; `draw` makes it trace itself in as it enters the view */
export function Flourish({ className = "", draw = true }: { className?: string; draw?: boolean }) {
  const half = "M206,20 C214,20 218,12 226,10 C234,8 240,14 238,20 C236,26 228,26 226,21 C224,16 230,13 234,16 C244,24 262,22 290,20 L396,20";
  return (
    <svg aria-hidden viewBox="0 0 400 40" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" data-reveal={draw ? "draw" : undefined} className={className}>
      <path pathLength={1} d="M200,12 L205,20 L200,28 L195,20 Z" />
      <path pathLength={1} d={half} vectorEffect="non-scaling-stroke" />
      <path pathLength={1} d={half} transform="translate(400 0) scale(-1 1)" vectorEffect="non-scaling-stroke" />
      <circle pathLength={1} cx="262" cy="13" r="1.4" /><circle pathLength={1} cx="138" cy="13" r="1.4" />
    </svg>
  );
}

/** "I", "II"... for chapter marks */
export const roman = (n: number) => ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"][n - 1] ?? String(n);
