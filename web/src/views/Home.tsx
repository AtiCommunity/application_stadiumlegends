import type { Player } from "../../../server/src/api.ts";
import { Character } from "../character/Character.tsx";
import { Scene } from "../character/Scene.tsx";
import { useLocale } from "../i18n/useLocale.tsx";
import { Link } from "../navigation.tsx";
import { useTitle } from "../useTitle.ts";

export function Home({ player }: { player: Player }) {
  const { t } = useLocale();
  useTitle();
  return (
    <main className="home">
      <div className="intro">
        <h1>{player.nickname}</h1>
        <p className="tagline">{t(`position.${player.position}`)}</p>
      </div>
      <Scene>
        <Character look={player.look} label={player.nickname} />
      </Scene>
      <Link className="button" href="/look">{t("look.title")}</Link>
    </main>
  );
}
