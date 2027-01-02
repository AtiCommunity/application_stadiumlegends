/** Everything that a member can do for the club, or with it, in one list. */
import type { ReactNode } from "react";
import type { Club } from "../../../server/src/api.ts";
import { may } from "../../../server/src/game/club.ts";
import { useLocale } from "../i18n/useLocale.tsx";
import { BackIcon, BoardIcon, ChatIcon, CoinIcon, CupIcon, StarIcon } from "../icons.tsx";
import { Crest } from "../matches/Crest.tsx";
import { Hanger } from "../matches/Jersey.tsx";
import { shirtOf } from "../matches/shirts.ts";
import { Link } from "../navigation.tsx";
import { useProgress } from "../progress/useProgress.tsx";

/** What opens from the list. The first two take the place of the ground, the others come above the screen. */
export type ClubAction = "lineup" | "shirt" | "donation" | "stars" | "edit" | "chat" | "leave";

export function Actions({ club, dresses, onOpen }: { club: Club; /** The reader may change the shirt. */ dresses: boolean; onOpen(action: ClubAction): void }) {
  const { t } = useLocale();
  const { known } = useProgress();
  const unread = typeof known === "object" && known.progress.news.chat;
  const hired = club.you?.hired ?? false;
  const edits = club.you !== null && club.game === null && club.crest !== null && may(club.you.role, "edit");
  const entry = (action: ClubAction, icon: ReactNode, name: string, unread = false) => (
    <li key={action}><button type="button" className={unread ? "news" : undefined} onClick={() => onOpen(action)}>{icon}<span>{name}</span></button></li>
  );
  return (
    <section className="club-actions" aria-labelledby="club-actions">
      <h2 id="club-actions">{t("club.actions")}</h2>
      {hired && <p>{t("club.hired")}</p>}
      <ul>
        {club.you && entry("chat", <ChatIcon />, t(unread ? "chat.unread" : "chat.open"), unread)}
        {club.inside && entry("lineup", <BoardIcon />, t("lineup.title"))}
        {club.inside && dresses && entry("shirt", <Hanger kit={shirtOf(club)} />, t("shirt.title"))}
        {club.inside && entry("donation", <CoinIcon />, t("club.actions.coins"))}
        {club.inside && entry("stars", <StarIcon />, t("club.actions.stars"))}
        {edits && entry("edit", <Crest design={club.crest} />, t("edit.open"))}
        <li><Link href="/clubs"><CupIcon /><span>{t(hired ? "clubs.find" : "clubs.others")}</span></Link></li>
        {!hired && entry("leave", <BackIcon />, t("club.leave"))}
      </ul>
    </section>
  );
}
