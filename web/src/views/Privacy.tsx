import { SETTINGS } from "../../../server/src/game/settings.ts";
import type { MessageKey } from "../i18n/index.ts";
import { useLocale } from "../i18n/useLocale.tsx";
import { Link } from "../navigation.tsx";
import { Contact, Publisher, useLegal } from "./Legal.tsx";

const COMPLAINTS = "https://www.cnil.fr/fr/plaintes";

/** What the server keeps. Each line says what, why and how long: change it along with the code. */
const KEPT: MessageKey[] = ["privacy.kept.player", "privacy.kept.account", "privacy.kept.matches", "privacy.kept.messages", "privacy.kept.letters", "privacy.kept.session", "privacy.kept.links", "privacy.kept.address", "privacy.kept.reports", "privacy.kept.decisions", "privacy.kept.log"];

export function Privacy() {
  const { t } = useLocale();
  const known = useLegal("privacy.title");
  const { kept, match, moderation, club, letters } = SETTINGS;
  const days = {
    "privacy.kept.player": kept.guestDays, "privacy.kept.matches": match.daysKept, "privacy.kept.messages": club.chat.daysKept, "privacy.kept.letters": letters.daysKept, "privacy.kept.session": kept.sessionDays, "privacy.kept.reports": moderation.keptDays, "privacy.kept.decisions": moderation.logDays,
  } as Partial<Record<MessageKey, number>>;
  return (
    <main className="account legal">
      <h1>{t("privacy.title")}</h1>
      <p>{t("privacy.short")}</p>
      <section>
        <h2>{t("privacy.who")}</h2>
        {known === "unreachable" ? <p>{t("legal.unavailable")}</p> : <><Publisher known={known} /><Contact known={known} /></>}
      </section>
      <section>
        <h2>{t("privacy.kept")}</h2>
        <ul>
          {KEPT.map((key) => <li key={key}>{t(key, { days: days[key] ?? 0, hours: kept.linkHours, minutes: kept.limitMinutes })}</li>)}
        </ul>
      </section>
      <section>
        <h2>{t("privacy.why")}</h2>
        <p>{t("privacy.why.text")}</p>
      </section>
      <section>
        <h2>{t("privacy.seen")}</h2>
        <p>{t("privacy.seen.players")}</p>
        <p>{t("privacy.seen.others")}</p>
      </section>
      <section>
        <h2>{t("privacy.browser")}</h2>
        <p>{t("privacy.browser.text", { days: kept.sessionDays })}</p>
      </section>
      <section>
        <h2>{t("privacy.rights")}</h2>
        <p>{t("privacy.rights.delete")}</p>
        <p>{t("privacy.rights.text")}</p>
        <p><a href={COMPLAINTS}>{t("privacy.rights.complain")}</a></p>
      </section>
      <Link className="quiet" href="/legal">{t("legal.title")}</Link>
      <Link className="quiet" href="/">{t("notFound.home")}</Link>
    </main>
  );
}
