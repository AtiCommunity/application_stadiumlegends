/** What a member can do that is not on the ground of the club. */
import type { Club } from "../../../server/src/api.ts";
import { useLocale } from "../i18n/useLocale.tsx";
import { BackIcon, CupIcon } from "../icons.tsx";
import { Link } from "../navigation.tsx";

export function Actions({ club, onLeave }: { club: Club; onLeave(): void }) {
  const { t } = useLocale();
  const hired = club.you?.hired ?? false;
  return (
    <section className="club-actions" aria-labelledby="club-actions">
      <h2 id="club-actions" className="unseen">{t("club.actions")}</h2>
      {hired && <p>{t("club.hired")}</p>}
      <ul>
        <li><Link href="/clubs"><CupIcon /><span>{t(hired ? "clubs.find" : "clubs.others")}</span></Link></li>
        {!hired && <li><button type="button" onClick={onLeave}><BackIcon /><span>{t("club.leave")}</span></button></li>}
      </ul>
    </section>
  );
}
