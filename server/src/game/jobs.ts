import { JOBS, type Job } from "../content/jobs.ts";
import { SETTINGS } from "./settings.ts";

export interface JobOffer {
  job: Job;
  minutes: number;
  energy: number;
  coins: number;
}

/** One offer per shift length, each for a different job. `managerBonus`: 0.1 pays 10% more. */
export function drawJobs(random: () => number, { level, managerBonus }: { level: number; managerBonus: number }): JobOffer[] {
  const { shifts, coinsPerEnergy, spread, bonusPerLevel } = SETTINGS.jobs;
  const left = [...JOBS];
  return shifts.map(({ minutes, energy }) => {
    const [job] = left.splice(Math.floor(random() * left.length), 1);
    const luck = 1 + spread * (2 * random() - 1);
    const coins = Math.round(energy * coinsPerEnergy * luck * (1 + bonusPerLevel * (level - 1)) * (1 + managerBonus));
    return { job: job!, minutes, energy, coins };
  });
}
