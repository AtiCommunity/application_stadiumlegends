import type { Progress } from "../../../server/src/api.ts";
import { SETTINGS } from "../../../server/src/game/settings.ts";
import { useLocale } from "../i18n/useLocale.tsx";

/** Brings another selection at once: free once a day, then for a star. */
export function Renew({ free, progress, sending, onPress }: { free: boolean; progress: Progress; sending: boolean; onPress(): void }) {
  const { t } = useLocale();
  const { renewalStars } = SETTINGS.shop;
  const blocked = sending || (!free && progress.stars < renewalStars);
  return (
    <button type="button" className="renew" aria-label={t(free ? "shop.renew.free" : "shop.renew.price")} aria-disabled={blocked} onClick={() => !blocked && onPress()}>
      {t("shop.renew")} <b>{free ? t("shop.free") : `${renewalStars} ★`}</b>
    </button>
  );
}
