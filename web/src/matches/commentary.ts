import type { Moment } from "../../../server/src/api.ts";
import type { MessageKey, Params } from "../i18n/index.ts";

interface Names {
  players: readonly { name: string }[];
}

/** What the commentator says about a moment. */
export function momentText(
  t: (key: MessageKey, params: Params) => string,
  { side, action, line, actor, rival, foul, report }: Moment,
  lineups: { home: Names; away: Names },
): string {
  const other = side === "home" ? "away" : "home";
  const tell = (key: string, against: number) => t(key as MessageKey, {
    actor: lineups[side].players[actor]!.name,
    rival: lineups[other].players[against]!.name,
  });
  const told = tell(`match.${report ? `${report}.` : ""}${action}.${line}`, rival);
  return foul ? `${tell(`match.foul.${foul.line}`, foul.by)} ${told}` : told;
}
