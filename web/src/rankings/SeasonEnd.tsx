/** What the last seasons brought. It is already paid: this only tells why. */
import type { Trophy } from "../../../server/src/api.ts";
import { useLocale } from "../i18n/useLocale.tsx";
import { StarIcon } from "../icons.tsx";
import { Trophies } from "./Trophies.tsx";

export function SeasonEnd({ trophies, onClose }: { trophies: Trophy[]; onClose(): void }) {
  const { t } = useLocale();
  return (
    <section className="season-end" aria-labelledby="season-end">
      <h2 id="season-end">{t("season.title")}</h2>
      <p>{t("season.text")}</p>
      <Trophies trophies={trophies}>
        {({ stars }) => <><span className="unseen">{t("daily.stars", { amount: stars })}</span><span aria-hidden="true">+{stars}</span> <StarIcon /></>}
      </Trophies>
      <button type="button" className="button" onClick={onClose}>{t("season.close")}</button>
    </section>
  );
}
