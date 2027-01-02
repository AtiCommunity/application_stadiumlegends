/** What a member can do that is not on the ground of the club. */
import type { ReactNode } from "react";
import type { Club } from "../../../server/src/api.ts";
import { may } from "../../../server/src/game/club.ts";
import { useLocale } from "../i18n/useLocale.tsx";
import { BackIcon, CupIcon } from "../icons.tsx";
import { Crest } from "../matches/Crest.tsx";
import { Link } from "../navigation.tsx";

/** What opens above the screen. */
export type ClubAction = "edit" | "leave";

export function Actions({ club, onOpen }: { club: Club; onOpen(action: ClubAction): void }) {
  const { t } = useLocale();
  const hired = club.you?.hired ?? false;
  const edits = club.you !== null && club.game === null && club.crest !== null && may(club.you.role, "edit");
  const entry = (action: ClubAction, icon: ReactNode, name: string) => (
    <li key={action}><button type="button" onClick={() => onOpen(action)}>{icon}<span>{name}</span></button></li>
  );
  return (
    <section className="club-actions" aria-labelledby="club-actions">
      <h2 id="club-actions" className="unseen">{t("club.actions")}</h2>
      {hired && <p>{t("club.hired")}</p>}
      <ul>
        {edits && entry("edit", <Crest design={club.crest} />, t("edit.open"))}
        <li><Link href="/clubs"><CupIcon /><span>{t(hired ? "clubs.find" : "clubs.others")}</span></Link></li>
        {!hired && entry("leave", <BackIcon />, t("club.leave"))}
      </ul>
    </section>
  );
}
