/** What the last seasons brought. It is already paid: this only tells why. */
import type { Trophy } from "../../../server/src/api.ts";
import { useLocale } from "../i18n/useLocale.tsx";
import { CupIcon, StarIcon } from "../icons.tsx";
import { clubName } from "../matches/club.ts";
import { Crest } from "../matches/Crest.tsx";

export function SeasonEnd({ trophies, onClose }: { trophies: Trophy[]; onClose(): void }) {
  const { t } = useLocale();
  return (
    <section className="season-end" aria-labelledby="season-end">
      <h2 id="season-end">{t("season.title")}</h2>
      <p>{t("season.text")}</p>
      <ul>
        {trophies.map(({ season, kind, rank, club, stars }) => (
          <li key={`${season}.${kind}`}>
            {club ? <Crest design={club.crest} /> : <CupIcon />}
            <span>{t(`season.${kind}`, { rank: rank ?? "", club: club ? clubName(t, club) : "" })}</span>
            <b><span className="unseen">{t("daily.stars", { amount: stars })}</span><span aria-hidden="true">+{stars}</span> <StarIcon /></b>
          </li>
        ))}
      </ul>
      <button type="button" className="button" onClick={onClose}>{t("season.close")}</button>
    </section>
  );
}
