import { useState } from "react";
import type { Player, Shop } from "../../../server/src/api.ts";
import { ITEMS } from "../../../server/src/content/items.ts";
import { resalePrice, SLOTS } from "../../../server/src/game/gear.ts";
import { Confirmation } from "../account/Confirmation.tsx";
import { useLocale } from "../i18n/useLocale.tsx";
import { Link } from "../navigation.tsx";
import { Action } from "../progress/Action.tsx";
import { Shelves } from "../progress/Shelves.tsx";
import { ShopGate } from "../progress/ShopGate.tsx";
import { PlayerSheet } from "../progress/PlayerSheet.tsx";
import { useProgress } from "../progress/useProgress.tsx";
import { useShop } from "../progress/useShop.ts";
import { useTitle } from "../useTitle.ts";
import { Sides } from "./Sides.tsx";

const isWorn = (owned: Shop["owned"], item: string) => owned.some((one) => one.item === item && one.worn);

export function Wardrobe({ player }: { player: Player }) {
  const { t } = useLocale();
  const { known } = useProgress();
  const { shop, load, deal, sending, failure } = useShop();
  const [selling, setSelling] = useState<string | null>(null);
  useTitle(t("look.title"));

  const sell = async (item: string) => {
    await deal("sell", { item });
    setSelling(null);
  };

  return (
    <main className="closet">
      <div className="intro">
        <h1>{t("look.title")}</h1>
        <Sides />
      </div>
      <PlayerSheet player={player} />
      <div className="panel">
        {failure && <p className="failure" role="alert">{t(failure)}</p>}
        <ShopGate shop={shop} known={known} onRetry={load}>
          {({ owned }, progress) => (
            <>
              {owned.length === 0 && (
                <>
                  <p>{t("wardrobe.empty")}</p>
                  <Link className="button big" href="/shop">{t("wardrobe.shop")}</Link>
                </>
              )}
              <Shelves
                items={SLOTS.flatMap((slot) => owned.map(({ item }) => item).filter((item) => ITEMS[item]!.slot === slot))}
                label={t("wardrobe.gear")}
                player={player}
                progress={progress}
                tag={(item) => (isWorn(owned, item) ? "✓" : null)}
              >
                {(item, about) => {
                  const price = resalePrice(ITEMS[item]!);
                  const worn = isWorn(owned, item);
                  return selling === item ? (
                    <Confirmation
                      title={t("wardrobe.undress.title")}
                      confirm={t("wardrobe.undress")}
                      sending={sending}
                      onConfirm={() => void sell(item)}
                      onCancel={() => setSelling(null)}
                    >
                      <p>{t("wardrobe.undress.text")}</p>
                    </Confirmation>
                  ) : (
                    <div className="actions">
                      {price !== null && (
                        <Action about={about} plain busy={sending} onPress={() => (worn ? setSelling(item) : void sell(item))}>
                          {t("item.sell", { coins: price })}
                        </Action>
                      )}
                      <Action about={about} busy={sending} onPress={() => void deal("wear", { item, worn: !worn })}>
                        {t(worn ? "item.remove" : "item.wear")}
                      </Action>
                    </div>
                  );
                }}
              </Shelves>
            </>
          )}
        </ShopGate>
      </div>
    </main>
  );
}
