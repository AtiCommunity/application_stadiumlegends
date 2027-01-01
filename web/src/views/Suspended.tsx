import type { Me, Player } from "../../../server/src/api.ts";
import { LeaveAccount } from "../account/LeaveAccount.tsx";
import { useLocale } from "../i18n/useLocale.tsx";
import { LegalLinks } from "../LegalLinks.tsx";
import { useTitle } from "../useTitle.ts";

/** Instead of every other screen, until the suspension ends. */
export function Suspended({ me, player, until }: { me: Me; player: Player; until: string }) {
  const { t, locale } = useLocale();
  useTitle(t("suspended.title"));
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "long", timeStyle: "short" }).format(new Date(until));
  return (
    <main className="account">
      <h1>{t("suspended.title")}</h1>
      <p>{t("suspended.text", { nickname: player.nickname, date })}</p>
      <p>{t("suspended.contact")}</p>
      <LeaveAccount me={me} nickname={player.nickname} />
      <LegalLinks />
    </main>
  );
}
