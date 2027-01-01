import { useLocale } from "../i18n/useLocale.tsx";
import { usePlayer } from "../session/usePlayer.tsx";
import { useTitle } from "../useTitle.ts";

export function Unreachable({ onRetry }: { onRetry?(): Promise<void> }) {
  const { t } = useLocale();
  const { refresh } = usePlayer();
  useTitle();
  return (
    <main className="page">
      <h1>{t("app.name")}</h1>
      <p className="tagline" role="alert">{t("error.unreachable")}</p>
      <button type="button" className="button" onClick={() => void (onRetry ?? refresh)()}>{t("error.retry")}</button>
    </main>
  );
}
