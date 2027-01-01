import { useState } from "react";
import type { Me } from "../../../server/src/api.ts";
import { useLocale } from "../i18n/useLocale.tsx";
import { navigate } from "../navigation.tsx";
import { call } from "../session/api.ts";
import { usePlayer } from "../session/usePlayer.tsx";
import { useSend } from "../useSend.ts";
import { Confirmation } from "./Confirmation.tsx";
import { PasswordField } from "./Form.tsx";

/** Logging out, and deleting the account. */
export function LeaveAccount({ me, nickname }: { me: Me; nickname: string }) {
  const { t } = useLocale();
  const { refresh } = usePlayer();
  const { send, sending, failure } = useSend();
  const [asking, setAsking] = useState<"logout" | "delete" | null>(null);
  const guest = me.account === "guest";

  const leave = async (request: () => Promise<unknown>) => {
    const gone = await send(async () => {
      await request();
      await refresh();
    });
    if (gone) navigate("/");
  };
  const logOut = () => leave(() => call("POST", "/api/account/logout"));

  return (
    <>
      <button type="button" className="button plain" aria-disabled={sending} onClick={() => (guest ? setAsking("logout") : logOut())}>
        {t("settings.logout")}
      </button>
      {asking === "logout" && (
        <Confirmation title={t("logout.title")} confirm={t("logout.confirm")} sending={sending} onConfirm={logOut} onCancel={() => setAsking(null)}>
          <p>{t("logout.text", { nickname })}</p>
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
          <p>{t("delete.text", { nickname })}</p>
          {!guest && <PasswordField failure={failure} kind="current" />}
        </Confirmation>
      )}

      {failure && <p className="failure" role="alert">{t(failure)}</p>}
    </>
  );
}
