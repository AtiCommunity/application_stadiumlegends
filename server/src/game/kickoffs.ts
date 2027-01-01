import { dayAfter, gameDay, parisTime } from "./day.ts";
import { SETTINGS } from "./settings.ts";

/** The kick-offs around a moment, in order: those of the game day before, of this one and of the next. */
function around(now: Date): Date[] {
  const today = gameDay(now);
  return [dayAfter(today, -1), today, dayAfter(today, 1)].flatMap((day) => SETTINGS.club.kickOffHours.map((hour) => parisTime(day, hour)));
}

/** The latest kick-off, which may be this very moment. */
export const lastKickOff = (now: Date): Date => around(now).findLast((time) => time <= now)!;

export const nextKickOff = (now: Date): Date => around(now).find((time) => time > now)!;
