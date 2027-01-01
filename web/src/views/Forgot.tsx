import { useState } from "react";
import { AccountForm, EmailField } from "../account/Form.tsx";
import { Notice } from "../account/Notice.tsx";
import { useLocale } from "../i18n/useLocale.tsx";
import { Link } from "../navigation.tsx";
import { call } from "../session/api.ts";
import { useSend } from "../useSend.ts";
import { useTitle } from "../useTitle.ts";

export function Forgot() {
  const { t, locale } = useLocale();
  const { send, sending, failure } = useSend();
  const [sent, setSent] = useState(false);
  useTitle(t("forgot.title"));

  if (sent) {
    return (
      <Notice title={t("signUp.sent.title")}>
        <p>{t("forgot.sent")}</p>
      </Notice>
    );
  }
  return (
    <main className="account">
      <h1>{t("forgot.title")}</h1>
      <AccountForm
        button={t("forgot.submit")}
        sending={sending}
        failure={failure}
        onSubmit={async ({ email }) => {
          if (await send(() => call("POST", "/api/account/forgot", { email, locale }))) setSent(true);
        }}
      >
        <EmailField failure={failure} autoComplete="email" />
      </AccountForm>
      <Link className="quiet" href="/login">{t("login.title")}</Link>
    </main>
  );
}
