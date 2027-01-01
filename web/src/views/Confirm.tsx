import { useState } from "react";
import { AccountForm } from "../account/Form.tsx";
import { forgetLink, linkToken } from "../account/link.ts";
import { Notice } from "../account/Notice.tsx";
import { useLocale } from "../i18n/useLocale.tsx";
import { Link } from "../navigation.tsx";
import { call } from "../session/api.ts";
import { usePlayer } from "../session/usePlayer.tsx";
import { useSend } from "../useSend.ts";
import { useTitle } from "../useTitle.ts";

/** Waits for a press: mail scanners open links, and would use this one up. */
export function Confirm() {
  const { t } = useLocale();
  const { me, refresh } = usePlayer();
  const { send, sending, failure } = useSend();
  const [done, setDone] = useState(false);
  const account = typeof me === "object" ? me.account : "none";
  useTitle(t("confirm.title"));

  if (done) {
    return (
      <Notice title={t("confirm.done")}>
        <p>{t("confirm.done.text")}</p>
        {account === "permanent"
          ? <Link className="button" href="/">{t("notFound.home")}</Link>
          : <Link className="button" href="/login">{t("login.title")}</Link>}
      </Notice>
    );
  }
  return (
    <main className="account">
      <h1>{t("confirm.title")}</h1>
      <p>{t("confirm.text")}</p>
      <AccountForm
        button={t("confirm.submit")}
        sending={sending}
        failure={failure}
        onSubmit={async () => {
          const confirmed = await send(async () => {
            await call("POST", "/api/account/confirm", { token: linkToken() });
            forgetLink();
            await refresh();
          });
          if (confirmed) setDone(true);
        }}
      />
      {failure === "error.link_expired" && (account === "guest"
        ? <Link className="button" href="/sign-up">{t("signUp.title")}</Link>
        : <Link className="button" href="/login">{t("login.title")}</Link>)}
    </main>
  );
}
