import { useLocale } from "../i18n/useLocale.tsx";
import { Link } from "../navigation.tsx";

/** Clubs run by players are for those who can come back from any device. */
export function SignFirst() {
  const { t } = useLocale();
  return (
    <aside className="invitation">
      <p>{t("error.guest")}</p>
      <Link className="button" href="/sign-up">{t("invite.accept")}</Link>
    </aside>
  );
}
