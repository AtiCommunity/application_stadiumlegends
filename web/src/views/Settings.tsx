import type { Me, Player } from "../../../server/src/api.ts";
import { LeaveAccount } from "../account/LeaveAccount.tsx";
import { SideScene } from "../character/SideScene.tsx";
import { LanguageSwitch } from "../Frame.tsx";
import { useLocale } from "../i18n/useLocale.tsx";
import { LegalLinks } from "../LegalLinks.tsx";
import { Link } from "../navigation.tsx";
import { useTitle } from "../useTitle.ts";

export function Settings({ me, player }: { me: Me; player: Player }) {
  const { t } = useLocale();
  useTitle(t("settings.title"));
  return (
    <main className="account">
      <SideScene />
      <h1>{t("settings.title")}</h1>
      <LanguageSwitch />
      {me.account === "guest" ? (
        <>
          <p>{t("settings.guest", { nickname: player.nickname })}</p>
          <Link className="button" href="/sign-up">{t("signUp.title")}</Link>
        </>
      ) : <p>{t("settings.permanent", { nickname: player.nickname, email: me.email ?? "" })}</p>}
      <LeaveAccount me={me} nickname={player.nickname} />
      <Link className="quiet" href="/">{t("notFound.home")}</Link>
      <LegalLinks />
    </main>
  );
}
