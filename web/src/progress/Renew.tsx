import type { Progress } from "../../../server/src/api.ts";
import { SETTINGS } from "../../../server/src/game/settings.ts";
import { useLocale } from "../i18n/useLocale.tsx";

/** Brings another selection at once, for a star. */
export function Renew({ progress, sending, onPress }: { progress: Progress; sending: boolean; onPress(): void }) {
  const { t } = useLocale();
  const { renewalStars } = SETTINGS.shop;
  const blocked = sending || progress.stars < renewalStars;
  return (
    <button type="button" className="renew" aria-label={t("shop.renew.price")} aria-disabled={blocked} onClick={() => !blocked && onPress()}>
      {t("shop.renew")} <b>{renewalStars} ★</b>
    </button>
  );
}
