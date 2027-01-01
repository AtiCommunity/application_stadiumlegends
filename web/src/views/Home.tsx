import type { Player } from "../../../server/src/api.ts";
import { CLUBS } from "../../../server/src/content/clubs.ts";
import { Invitation } from "../account/Invitation.tsx";
import { Character } from "../character/Character.tsx";
import { Scene } from "../character/Scene.tsx";
import { useLocale } from "../i18n/useLocale.tsx";
import { clubName } from "../matches/club.ts";
import { Crest } from "../matches/Crest.tsx";
import { Link } from "../navigation.tsx";
import { Status } from "../progress/Status.tsx";
import { useProgress } from "../progress/useProgress.tsx";
import { useTitle } from "../useTitle.ts";

export function Home({ player, guest }: { player: Player; guest: boolean }) {
  const { t } = useLocale();
  const { known } = useProgress();
  const match = typeof known === "object" ? known.progress.match : null;
  useTitle();
  return (
    <main className="home">
      <div className="intro">
        <h1>{player.nickname}</h1>
        <p className="tagline">{t(`position.${player.position}`)}</p>
        <p className="club"><Crest design={CLUBS[player.club]} /> {t(clubName(player.club))}</p>
      </div>
      <Scene>
        <Character look={player.look} outfit={player.outfit} label={player.nickname} />
      </Scene>
      <Status />
      {match && <Link className="button plain" href={`/match/${match.id}`}>{t(match.settled ? "home.match.report" : "home.match.live")}</Link>}
      <Link className="button big" href="/training">{t("home.train")}</Link>
      {guest && <Invitation />}
    </main>
  );
}
