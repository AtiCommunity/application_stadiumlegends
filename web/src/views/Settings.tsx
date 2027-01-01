import { useState } from "react";
import type { Me, Player } from "../../../server/src/api.ts";
import { Confirmation } from "../account/Confirmation.tsx";
import { PasswordField } from "../account/Form.tsx";
import { LanguageSwitch } from "../Frame.tsx";
import { useLocale } from "../i18n/useLocale.tsx";
import { LegalLinks } from "../LegalLinks.tsx";
import { Link, navigate } from "../navigation.tsx";
import { call } from "../session/api.ts";
import { usePlayer } from "../session/usePlayer.tsx";
import { useSend } from "../useSend.ts";
import { useTitle } from "../useTitle.ts";

export function Settings({ me, player }: { me: Me; player: Player }) {
  const { t } = useLocale();
  const { refresh } = usePlayer();
  const { send, sending, failure } = useSend();
  const [asking, setAsking] = useState<"logout" | "delete" | null>(null);
  const guest = me.account === "guest";
  useTitle(t("settings.title"));

  const leave = async (request: () => Promise<unknown>) => {
    const gone = await send(async () => {
      await request();
      await refresh();
    });
    if (gone) navigate("/");
  };
  const logOut = () => leave(() => call("POST", "/api/account/logout"));

  return (
    <main className="account">
      <h1>{t("settings.title")}</h1>
      <LanguageSwitch />
      {guest ? (
        <>
          <p>{t("settings.guest", { nickname: player.nickname })}</p>
          <Link className="button" href="/sign-up">{t("signUp.title")}</Link>
        </>
      ) : <p>{t("settings.permanent", { nickname: player.nickname, email: me.email ?? "" })}</p>}

      <button type="button" className="button plain" aria-disabled={sending} onClick={() => (guest ? setAsking("logout") : logOut())}>
        {t("settings.logout")}
      </button>
      {asking === "logout" && (
        <Confirmation title={t("logout.title")} confirm={t("logout.confirm")} sending={sending} onConfirm={logOut} onCancel={() => setAsking(null)}>
          <p>{t("logout.text", { nickname: player.nickname })}</p>
        </Confirmation>
      )}

      <button type="button" className="button plain" onClick={() => setAsking("delete")}>{t("settings.delete")}</button>
      {asking === "delete" && (
        <Confirmation
          title={t("delete.title")}
          confirm={t("delete.confirm")}
          sending={sending}
          onConfirm={({ password }) => leave(() => call("DELETE", "/api/account", guest ? {} : { password }))}
          onCancel={() => setAsking(null)}
        >
          <p>{t("delete.text", { nickname: player.nickname })}</p>
          {!guest && <PasswordField failure={failure} kind="current" />}
        </Confirmation>
      )}

      {failure && <p className="failure" role="alert">{t(failure)}</p>}
      <Link className="quiet" href="/">{t("notFound.home")}</Link>
      <LegalLinks />
    </main>
  );
}
