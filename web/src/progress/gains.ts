import type { Progress } from "../../../server/src/api.ts";

const PLACE = { job: "/jobs", training: "/training" } as const;

/** The screens where the player has gains to collect. */
export const gainsAt = ({ activity, physioWaiting }: Progress): string[] =>
  [...activity?.gains ? [PLACE[activity.kind]] : [], ...physioWaiting > 0 ? ["/physio"] : []];
