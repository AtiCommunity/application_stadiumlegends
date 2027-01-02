import { JOBS, type Job } from "../content/jobs.ts";
import { SETTINGS } from "./settings.ts";

export interface JobOffer {
  job: Job;
  coinsPerHour: number;
}

/** Different jobs, each with its pay. `managerBonus`: 0.1 pays 10% more. */
export function drawJobs(random: () => number, { level, managerBonus }: { level: number; managerBonus: number }): JobOffer[] {
  const { offers, coinsPerHour, spread, payGrowth } = SETTINGS.jobs;
  const left = [...JOBS];
  return Array.from({ length: offers }, () => {
    const [job] = left.splice(Math.floor(random() * left.length), 1);
    const luck = 1 + spread * (2 * random() - 1);
    return { job: job!, coinsPerHour: Math.round(coinsPerHour * luck * payGrowth ** (level - 1) * (1 + managerBonus)) };
  });
}
