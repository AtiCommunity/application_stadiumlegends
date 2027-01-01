import type { Moment } from "../../../server/src/api.ts";
import type { MessageKey, Params } from "../i18n/index.ts";

interface Names {
  players: readonly { name: string }[];
}

/** What the commentator says about a moment. */
export function momentText(
  t: (key: MessageKey, params: Params) => string,
  { side, action, line, actor, rival }: Moment,
  lineups: { home: Names; away: Names },
): string {
  const other = side === "home" ? "away" : "home";
  return t(`match.${action}.${line}` as MessageKey, {
    actor: lineups[side].players[actor]!.name,
    rival: lineups[other].players[rival]!.name,
  });
}
