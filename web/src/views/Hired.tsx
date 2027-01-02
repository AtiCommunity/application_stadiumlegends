import type { ClubCard, Player } from "../../../server/src/api.ts";
import { Character } from "../character/Character.tsx";
import { Scene } from "../character/Scene.tsx";
import { useLocale } from "../i18n/useLocale.tsx";
import { clubLine, clubName } from "../matches/club.ts";
import { Crest } from "../matches/Crest.tsx";
import { shirtOn } from "../matches/shirts.ts";
import { Link } from "../navigation.tsx";
import { useTitle } from "../useTitle.ts";

/** Right after creation: the first club, whose match has already kicked off. */
export function Hired({ player, club }: { player: Player; club: ClubCard }) {
  const { t } = useLocale();
  const title = t("hired.title", { nickname: player.nickname });
  useTitle(title);
  return (
    <main className="home hired">
      <div className="intro">
        <h1>{title}</h1>
      </div>
      <Scene>
        <Character look={player.look} shirt={shirtOn(player)} label={player.nickname} />
        <Crest design={club.crest} />
      </Scene>
      <section className="invitation">
        <h2>{clubName(t, club)}</h2>
        <p>{clubLine(t, club)}</p>
        <p>{t("hired.text")}</p>
        <Link className="button big" href="/match/latest">{t("hired.play")}</Link>
      </section>
    </main>
  );
}
