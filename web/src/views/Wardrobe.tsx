import type { Player } from "../../../server/src/api.ts";
import { useLocale } from "../i18n/useLocale.tsx";
import { Link } from "../navigation.tsx";
import { Locker } from "../progress/Locker.tsx";
import { PlayerSheet } from "../progress/PlayerSheet.tsx";
import { ShopGate } from "../progress/ShopGate.tsx";
import { useProgress } from "../progress/useProgress.tsx";
import { useShop } from "../progress/useShop.ts";
import { useTitle } from "../useTitle.ts";
import { Sides } from "./Sides.tsx";

export function Wardrobe({ player }: { player: Player }) {
  const { t } = useLocale();
  const { known } = useProgress();
  const { shop, load, deal, sending, failure } = useShop();
  useTitle(t("look.title"));

  return (
    <main className="closet">
      <div className="intro">
        <h1>{t("look.title")}</h1>
        <Sides />
      </div>
      <PlayerSheet player={player} editable />
      <div className="panel">
        {failure && <p className="failure" role="alert">{t(failure)}</p>}
        <ShopGate shop={shop} known={known} onRetry={load}>
          {({ owned }, progress) => (
            <Locker
              owned={owned}
              player={player}
              progress={progress}
              deal={deal}
              sending={sending}
              empty={(
                <>
                  <p>{t("wardrobe.empty")}</p>
                  <Link className="button big" href="/shop">{t("wardrobe.shop")}</Link>
                </>
              )}
            />
          )}
        </ShopGate>
      </div>
    </main>
  );
}
