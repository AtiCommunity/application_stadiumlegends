import type { Player } from "../../../server/src/api.ts";
import { Invitation } from "../account/Invitation.tsx";
import { Character } from "../character/Character.tsx";
import { Scene } from "../character/Scene.tsx";
import { useLocale } from "../i18n/useLocale.tsx";
import { Link } from "../navigation.tsx";
import { Status } from "../progress/Status.tsx";
import { useTitle } from "../useTitle.ts";

export function Home({ player, guest }: { player: Player; guest: boolean }) {
  const { t } = useLocale();
  useTitle();
  return (
    <main className="home">
      <div className="intro">
        <h1>{player.nickname}</h1>
        <p className="tagline">{t(`position.${player.position}`)}</p>
      </div>
      <Scene>
        <Character look={player.look} outfit={player.outfit} label={player.nickname} />
      </Scene>
      <Status />
      <Link className="button big" href="/training">{t("home.train")}</Link>
      {guest && <Invitation />}
    </main>
  );
}
