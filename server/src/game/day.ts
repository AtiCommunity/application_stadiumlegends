/** Game days follow the clock of Paris and change at 04:00. That hour exists once every night, even when the clocks change. */
const CHANGE_HOUR = 4;

const paris = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23",
});

function parisClock(date: Date) {
  const parts = Object.fromEntries(paris.formatToParts(date).map(({ type, value }) => [type, Number(value)]));
  return { year: parts["year"]!, month: parts["month"]!, day: parts["day"]!, hour: parts["hour"]! };
}

/** The game day under way, as "2027-01-31". */
export function gameDay(now: Date): string {
  const { year, month, day, hour } = parisClock(now);
  return new Date(Date.UTC(year, month - 1, hour < CHANGE_HOUR ? day - 1 : day)).toISOString().slice(0, 10);
}

/** When the next game day starts. */
export function nextDayAt(now: Date): Date {
  const tomorrow = new Date(`${gameDay(now)}T00:00:00Z`);
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
  // Paris is one hour ahead of UTC in winter, two in summer.
  const [summer, winter] = [2, 1].map((ahead) => new Date(tomorrow.getTime() + (CHANGE_HOUR - ahead) * 3_600_000));
  return parisClock(summer!).hour === CHANGE_HOUR ? summer! : winter!;
}
