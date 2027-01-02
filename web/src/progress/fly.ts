/** Where each gain goes: the element that carries it as `data-gain`. */
export type Target = "coins" | "stars" | "energy" | "player";

const COPIES = 6;
const FLIGHT_MS = 650;
const APART_MS = 55;

/**
 * The drawings of the list fly to where the player keeps each thing. Resolves when they have landed.
 * At once for who prefers still pictures.
 */
export async function fly(list: HTMLElement | null): Promise<void> {
  if (!list?.animate || !matchMedia("(prefers-reduced-motion: no-preference)").matches) return;
  const flights = [...list.querySelectorAll<HTMLElement>("[data-to]")].flatMap((row) => {
    const drawing = row.querySelector("svg");
    const target = document.querySelector(`[data-gain="${row.dataset["to"]}"]`);
    if (!drawing || !target) return [];
    const [from, to] = [drawing.getBoundingClientRect(), target.getBoundingClientRect()];
    // A button of the bar may be out of sight: they then leave by that side.
    const end = {
      x: Math.min(innerWidth, Math.max(0, to.left + to.width / 2)) - from.left - from.width / 2,
      y: Math.min(innerHeight, Math.max(0, to.top + to.height / 2)) - from.top - from.height / 2,
    };
    return Array.from({ length: COPIES }, (_, index) => {
      const copy = drawing.cloneNode(true) as SVGSVGElement;
      copy.classList.add("flying");
      copy.setAttribute("aria-hidden", "true");
      Object.assign(copy.style, { left: `${from.left}px`, top: `${from.top}px`, width: `${from.width}px`, height: `${from.height}px` });
      document.body.append(copy);
      const angle = (index / COPIES) * 2 * Math.PI;
      const burst = `translate(${Math.cos(angle) * 45}px, ${Math.sin(angle) * 45}px) scale(1.25)`;
      const landed = `translate(${end.x}px, ${end.y}px) scale(0.5)`;
      const flight = copy.animate(
        [{ transform: "none", easing: "ease-out" }, { transform: burst, offset: 0.35, easing: "ease-in" }, { transform: landed }],
        { duration: FLIGHT_MS, delay: index * APART_MS, fill: "both" },
      );
      if (index === 0) void flight.finished.then(() => target.animate([{ scale: 1 }, { scale: 1.25 }, { scale: 1 }], { duration: 160, iterations: 3 })).catch(() => {});
      return { copy, flight };
    });
  });
  // A page out of sight draws nothing: the gains do not wait for it.
  const late = new Promise((resolve) => setTimeout(resolve, 2 * FLIGHT_MS + COPIES * APART_MS));
  await Promise.race([late, Promise.allSettled(flights.map(({ flight }) => flight.finished))]);
  for (const { copy } of flights) copy.remove();
}
