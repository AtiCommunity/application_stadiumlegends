/** What other players wrote to the reader, and their answers. */
import { useLocale } from "../i18n/useLocale.tsx";
import { LetterBox } from "../letters/Letters.tsx";
import { useTitle } from "../useTitle.ts";

export function Mail() {
  const { t } = useLocale();
  useTitle(t("letters.title"));
  return (
    <main className="mail">
      <h1>{t("letters.title")}</h1>
      <LetterBox />
    </main>
  );
}
