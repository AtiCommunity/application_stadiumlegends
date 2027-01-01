import { AccountForm, EmailField, PasswordField } from "../account/Form.tsx";
import { useLeaveGuest } from "../account/useLeaveGuest.tsx";
import { useLocale } from "../i18n/useLocale.tsx";
import { LegalLinks } from "../LegalLinks.tsx";
import { Link, navigate } from "../navigation.tsx";
import { call } from "../session/api.ts";
import { usePlayer } from "../session/usePlayer.tsx";
import { useSend } from "../useSend.ts";
import { useTitle } from "../useTitle.ts";

export function Login() {
  const { t } = useLocale();
  const { refresh } = usePlayer();
  const { send, sending, failure } = useSend();
  useTitle(t("login.title"));

  const { ask, forget, warning } = useLeaveGuest(async (fields: { email: string; password: string }) => {
    const done = await send(async () => {
      await call("POST", "/api/account/login", fields);
      await refresh();
    });
    if (done) navigate("/");
  });

  return (
    <main className="account">
      <h1>{t("login.title")}</h1>
      <AccountForm button={t("login.title")} sending={sending} failure={failure} onSubmit={ask} onChange={forget}>
        <EmailField failure={failure} autoComplete="username" />
        <PasswordField failure={failure} kind="current" />
      </AccountForm>
      {warning}
      <Link className="quiet" href="/forgot">{t("forgot.title")}</Link>
      <Link className="quiet" href="/">{t("notFound.home")}</Link>
      <LegalLinks />
    </main>
  );
}
