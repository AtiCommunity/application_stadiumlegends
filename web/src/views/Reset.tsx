import { AccountForm, PasswordField } from "../account/Form.tsx";
import { forgetLink, linkToken } from "../account/link.ts";
import { useLeaveGuest } from "../account/useLeaveGuest.tsx";
import { useLocale } from "../i18n/useLocale.tsx";
import { Link, navigate } from "../navigation.tsx";
import { call } from "../session/api.ts";
import { usePlayer } from "../session/usePlayer.tsx";
import { useSend } from "../useSend.ts";
import { useTitle } from "../useTitle.ts";

export function Reset() {
  const { t } = useLocale();
  const { refresh } = usePlayer();
  const { send, sending, failure } = useSend();
  useTitle(t("reset.title"));

  const { ask, forget, warning } = useLeaveGuest(async ({ password }: { password: string }) => {
    const done = await send(async () => {
      await call("POST", "/api/account/reset", { token: linkToken(), password });
      forgetLink();
      await refresh();
    });
    if (done) navigate("/");
  });

  return (
    <main className="account">
      <h1>{t("reset.title")}</h1>
      <AccountForm button={t("reset.submit")} sending={sending} failure={failure} onSubmit={ask} onChange={forget}>
        <PasswordField failure={failure} kind="new" label="reset.password" />
      </AccountForm>
      {warning}
      {failure === "error.link_expired" && <Link className="button" href="/forgot">{t("forgot.title")}</Link>}
    </main>
  );
}
