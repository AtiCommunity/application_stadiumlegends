import { useState } from "react";
import { Beside } from "../account/Company.tsx";
import { AccountForm, EmailField, PasswordField } from "../account/Form.tsx";
import { Notice } from "../account/Notice.tsx";
import { useLocale } from "../i18n/useLocale.tsx";
import { LegalLinks } from "../LegalLinks.tsx";
import { Link } from "../navigation.tsx";
import { call } from "../session/api.ts";
import { usePlayer } from "../session/usePlayer.tsx";
import { useSend } from "../useSend.ts";
import { useTitle } from "../useTitle.ts";

export function SignUp() {
  const { t, locale } = useLocale();
  const { me } = usePlayer();
  const { send, sending, failure } = useSend();
  const [sent, setSent] = useState(false);
  useTitle(t("signUp.title"));

  if (sent) {
    return (
      <Notice title={t("signUp.sent.title")}>
        <p>{t("signUp.sent.text")}</p>
        <Link className="button" href="/">{t("notFound.home")}</Link>
      </Notice>
    );
  }
  return (
    <main className="account">
      {typeof me === "object" && me.player && <Beside look={me.player.look} outfit={me.player.outfit} />}
      <h1>{t("signUp.title")}</h1>
      <p>{t("signUp.text")}</p>
      <AccountForm
        button={t("signUp.submit")}
        sending={sending}
        failure={failure}
        onSubmit={async ({ email, password }) => {
          if (await send(() => call("POST", "/api/account/sign-up", { email, password, locale }))) setSent(true);
        }}
      >
        <EmailField failure={failure} autoComplete="username" />
        <PasswordField failure={failure} kind="new" />
      </AccountForm>
      <Link className="quiet" href="/login">{t("create.login")}</Link>
      <LegalLinks />
    </main>
  );
}
