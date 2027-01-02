/** The bar of a skill. Once full, it starts again above itself in the next colour. */

/** From how many points each colour is used, and its two shades: the gear, then the skill itself. */
const COLOURS = [
  { from: 0, gear: "#9be23c", own: "#3f9a28" },
  { from: 100, gear: "#ffe14d", own: "#d9a400" },
  { from: 1000, gear: "#ffac4d", own: "#e06f00" },
  { from: 10_000, gear: "#ff7a6b", own: "#c8281e" },
] as const;
/** The last colour is never full in practice. */
const END = 100_000;

/** `total`: with what is worn. */
export function SkillBar({ own, total }: { own: number; total: number }) {
  return (
    <svg viewBox="0 0 100 1" preserveAspectRatio="none" aria-hidden="true">
      {COLOURS.map(({ from, ...shades }, index) => {
        const to = COLOURS[index + 1]?.from ?? END;
        const width = (points: number) => 100 * Math.min(1, (points - from) / (to - from));
        return ([["gear", total], ["own", own]] as const).map(([shade, points]) =>
          points > from && <rect key={`${from} ${shade}`} width={width(points)} height="1" fill={shades[shade]} />);
      })}
    </svg>
  );
}
