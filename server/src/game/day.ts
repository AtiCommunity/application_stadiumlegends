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

/** The day that comes so many days after this one. */
export function dayAfter(day: string, days: number): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** A whole hour of a day on the clock of Paris, from 04:00 on: every one of them exists once. */
export function parisTime(day: string, hour: number): Date {
  // Paris is one hour ahead of UTC in winter, two in summer.
  const [summer, winter] = [2, 1].map((ahead) => new Date(Date.parse(`${day}T00:00:00Z`) + (hour - ahead) * 3_600_000));
  return parisClock(summer!).hour === hour ? summer! : winter!;
}

/** When the next game day starts. */
export const nextDayAt = (now: Date): Date => parisTime(dayAfter(gameDay(now), 1), CHANGE_HOUR);
