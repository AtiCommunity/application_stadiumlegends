import { useState } from "react";
import type { Player } from "../../../server/src/api.ts";
import { ITEMS } from "../../../server/src/content/items.ts";
import { resalePrice, SLOTS } from "../../../server/src/game/gear.ts";
import { Confirmation } from "../account/Confirmation.tsx";
import { Character } from "../character/Character.tsx";
import { Scene } from "../character/Scene.tsx";
import { useLocale } from "../i18n/useLocale.tsx";
import { Link } from "../navigation.tsx";
import { Action } from "../progress/Action.tsx";
import { ItemCard } from "../progress/ItemCard.tsx";
import { ShopGate } from "../progress/ShopGate.tsx";
import { Status } from "../progress/Status.tsx";
import { useProgress } from "../progress/useProgress.tsx";
import { useShop } from "../progress/useShop.ts";
import { useTitle } from "../useTitle.ts";
import { Sides } from "./Sides.tsx";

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
    <main className="studio">
      <div className="intro">
        <h1>{t("look.title")}</h1>
        <Sides />
      </div>
      <Status />
      <Scene>
        <Character look={player.look} outfit={player.outfit} label={player.nickname} />
      </Scene>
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
              {SLOTS.map((slot) => {
                const here = owned.filter(({ item }) => ITEMS[item]!.slot === slot);
                return here.length > 0 && (
                  <section key={slot} aria-labelledby={`slot-${slot}`}>
                    <h2 id={`slot-${slot}`}>{t(`slot.${slot}`)}</h2>
                    <ul className="choices">
                      {here.map(({ item, worn }) => {
                        const price = resalePrice(ITEMS[item]!);
                        return (
                          <ItemCard key={item} item={item} player={player} progress={progress}>
                            {(about) => (selling === item ? (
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
                            ))}
                          </ItemCard>
                        );
                      })}
                    </ul>
                  </section>
                );
              })}
            </>
          )}
        </ShopGate>
      </div>
    </main>
  );
}
