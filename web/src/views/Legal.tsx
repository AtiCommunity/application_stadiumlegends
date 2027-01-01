import type { ReactNode } from "react";
import type { LegalDetails } from "../../../server/src/api.ts";
import { useLocale } from "../i18n/useLocale.tsx";
import type { MessageKey } from "../i18n/index.ts";
import { Link } from "../navigation.tsx";
import { useLoad } from "../useLoad.ts";
import { useTitle } from "../useTitle.ts";

/** Both legal pages: the text is there at once, what the server knows of its owner joins it. */
export function useLegal(title: MessageKey) {
  const { t } = useLocale();
  const { data } = useLoad<LegalDetails>("/api/legal");
  useTitle(t(title));
  return typeof data === "object" ? data : data === "loading" ? null : "unreachable" as const;
}

export type Known = ReturnType<typeof useLegal>;

/** One of the details, or why it is not there. */
export function Detail({ known, children }: { known: Known; children(details: LegalDetails): ReactNode }) {
  const { t } = useLocale();
  if (!known) return <p aria-busy="true" />;
  return <p>{known === "unreachable" ? t("legal.unavailable") : children(known) ?? t("legal.missing")}</p>;
}

export function Contact({ known }: { known: Known }) {
  return <Detail known={known}>{({ contact }) => contact && <a href={`mailto:${contact}`}>{contact}</a>}</Detail>;
}

export function Publisher({ known }: { known: Known }) {
  const { t } = useLocale();
  // Staying unnamed is only allowed to those who name their host.
  return <Detail known={known}>{({ publisher, host }) => publisher ?? (host && t("legal.publisher.hidden"))}</Detail>;
}

export function Legal() {
  const { t } = useLocale();
  const known = useLegal("legal.title");
  return (
    <main className="account legal">
      <h1>{t("legal.title")}</h1>
      <section>
        <h2>{t("legal.publisher")}</h2>
        <Publisher known={known} />
      </section>
      <section>
        <h2>{t("legal.host")}</h2>
        <Detail known={known}>{({ host }) => host}</Detail>
      </section>
      <section>
        <h2>{t("legal.contact")}</h2>
        <p>{t("legal.contact.text")}</p>
        <Contact known={known} />
      </section>
      <section>
        <h2>{t("legal.source")}</h2>
        <p>{t("legal.source.text")}</p>
        <Detail known={known}>{({ source }) => <a href={source}>{source}</a>}</Detail>
      </section>
      <section>
        <h2>{t("legal.fiction")}</h2>
        <p>{t("legal.fiction.text")}</p>
      </section>
      <Link className="quiet" href="/privacy">{t("privacy.title")}</Link>
      <Link className="quiet" href="/">{t("notFound.home")}</Link>
    </main>
  );
}
