import type { ReactNode } from "react";
import type { Trophy } from "../../../server/src/api.ts";
import { useLocale } from "../i18n/useLocale.tsx";
import { CupIcon } from "../icons.tsx";
import { clubName } from "../matches/club.ts";
import { Crest } from "../matches/Crest.tsx";

/** What seasons brought, and why. `children`: what to write at the end of each line. */
export function Trophies<T extends Omit<Trophy, "stars">>({ trophies, children }: { trophies: T[]; children(trophy: T): ReactNode }) {
  const { t } = useLocale();
  return (
    <ul className="trophies">
      {trophies.map((trophy) => {
        const { season, kind, rank, club } = trophy;
        return (
          <li key={`${season}.${kind}`}>
            {club ? <Crest design={club.crest} /> : <CupIcon />}
            <span>{t(`season.${kind}`, { rank: rank ?? "", club: club ? clubName(t, club) : "" })}</span>
            <b>{children(trophy)}</b>
          </li>
        );
      })}
    </ul>
  );
}
