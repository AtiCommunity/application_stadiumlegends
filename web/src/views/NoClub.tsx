import type { Player } from "../../../server/src/api.ts";
import { Character } from "../character/Character.tsx";
import { Scene } from "../character/Scene.tsx";
import { useLocale } from "../i18n/useLocale.tsx";
import { shirtOn } from "../matches/shirts.ts";
import { Link } from "../navigation.tsx";
import { useTitle } from "../useTitle.ts";

/** The place of the club, for those who play without one. */
export function NoClub({ player }: { player: Player }) {
  const { t } = useLocale();
  useTitle(t("free.title"));
  return (
    <main className="home hired free">
      <div className="intro">
        <h1>{t("free.title")}</h1>
      </div>
      <Scene>
        <Character look={player.look} shirt={shirtOn(player)} label={player.nickname} />
      </Scene>
      <section className="invitation">
        <p>{t("free.text")}</p>
        <p>{t("free.missing")}</p>
        <Link className="button big" href="/clubs">{t("free.find")}</Link>
        <Link className="button plain" href="/clubs/new">{t("found.title")}</Link>
      </section>
    </main>
  );
}
