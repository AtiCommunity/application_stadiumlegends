import { SETTINGS } from "./settings.ts";

/** When each moment is told, and half-time, in seconds from kick-off, in a match that lasts `seconds`. */
export function schedule(minutes: readonly number[], seconds: number): { moments: number[]; halfTime: number } {
  const gap = seconds * SETTINGS.match.readingTime;
  const before = minutes.filter((minute) => minute <= 45).length;
  const times = minutes.toSpliced(before, 0, 45).map((minute) => (minute / 90) * seconds);
  // First leave enough time before the final whistle, then after the kick-off: both always fit.
  for (let index = times.length - 1, next = seconds; index >= 0; index--) next = times[index] = Math.min(times[index]!, next - gap);
  for (let index = 0, last = 0; index < times.length; index++) last = times[index] = Math.max(times[index]!, last + gap);
  const [halfTime] = times.splice(before, 1);
  return { moments: times, halfTime: halfTime! };
}
