import type { Player } from "../../../server/src/api.ts";
import { CLUBS } from "../../../server/src/content/clubs.ts";
import { Character } from "../character/Character.tsx";
import { Scene } from "../character/Scene.tsx";
import type { MessageKey } from "../i18n/index.ts";
import { useLocale } from "../i18n/useLocale.tsx";
import { clubName } from "../matches/club.ts";
import { Crest } from "../matches/Crest.tsx";
import { Link } from "../navigation.tsx";
import { useTitle } from "../useTitle.ts";

/** Right after creation: the first club, whose match has already kicked off. */
export function Hired({ player }: { player: Player }) {
  const { t } = useLocale();
  const title = t("hired.title", { nickname: player.nickname });
  const club = clubName(player.club);
  useTitle(title);
  return (
    <main className="home hired">
      <div className="intro">
        <h1>{title}</h1>
      </div>
      <Scene>
        <Character look={player.look} outfit={player.outfit} label={player.nickname} />
        <Crest design={CLUBS[player.club]} />
      </Scene>
      <section className="invitation">
        <h2>{t(club)}</h2>
        <p>{t(`${club}.line` as MessageKey)}</p>
        <p>{t("hired.text")}</p>
        <Link className="button big" href="/match/latest">{t("hired.play")}</Link>
      </section>
    </main>
  );
}
