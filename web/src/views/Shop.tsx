import { useState } from "react";
import type { Player, Progress, Shop as ShopState } from "../../../server/src/api.ts";
import { ITEMS } from "../../../server/src/content/items.ts";
import { itemPrice, type Outfit } from "../../../server/src/game/gear.ts";
import { SETTINGS } from "../../../server/src/game/settings.ts";
import { Seller } from "../character/Sellers.tsx";
import { useLocale } from "../i18n/useLocale.tsx";
import { Popup } from "../Popup.tsx";
import { Action } from "../progress/Action.tsx";
import { Legendary } from "../progress/Legendary.tsx";
import { Locker } from "../progress/Locker.tsx";
import { Shelves } from "../progress/Shelves.tsx";
import { ShopGate } from "../progress/ShopGate.tsx";
import { PlayerSheet, Sheet } from "../progress/PlayerSheet.tsx";
import { useProgress } from "../progress/useProgress.tsx";
import { useShop } from "../progress/useShop.ts";
import { useTitle } from "../useTitle.ts";

const owned = (shop: ShopState, item: string) => shop.owned.find((candidate) => candidate.item === item);

/** Says how many coins are missing. */
function useShort() {
  const { t } = useLocale();
  return (price: number, progress: Progress) => (price > progress.coins ? t("obstacle.coins", { coins: price - progress.coins }) : null);
}

export function Shop({ player }: { player: Player }) {
  const { t } = useLocale();
  const { known } = useProgress();
  const { shop, load, deal: ask, sending, failure } = useShop();
  const short = useShort();
  const [tried, setTried] = useState<Outfit>({});
  const [looked, setLooked] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  useTitle(t("shop.title"));

  const tryOn = (item: string) => {
    const { slot } = ITEMS[item]!;
    setTried(({ [slot]: before, ...rest }) => (before === item ? rest : { ...rest, [slot]: item }));
  };
  /** What is put on replaces what is tried on in the same place, in the shop as in the locker. */
  const deal: typeof ask = async (...what) => {
    const agreed = await ask(...what);
    if (agreed && what[0] === "wear") setTried(({ [ITEMS[what[1].item]!.slot]: _, ...rest }) => rest);
    return agreed;
  };
  const wear = (item: string) => deal("wear", { item, worn: true });
  const refusal = failure && <p className="failure" role="alert">{t(failure)}</p>;

  return (
    <main className="closet shop">
      <div className="intro">
        <h1>{t("shop.title")}</h1>
        <p className="tagline">{t("shop.text")}</p>
      </div>
      <PlayerSheet player={player} outfit={{ ...player.outfit, ...tried }} looked={looked} onLocker={() => setOpen(true)} />
      <div className="panel">
        {!open && refusal}
        <ShopGate shop={shop} known={known} onRetry={load}>
          {(shop, progress) => (
            <>
              {/* This page may be older than the server, and not know the item of the week. */}
              {shop.items.length === 0 && <p>{t("shop.empty")}</p>}
              <Shelves
                items={shop.items}
                label={t("shop.title")}
                player={player}
                progress={progress}
                onLook={setLooked}
                seller={<Seller />}
                counter={(
                  <button
                    type="button"
                    className="renew"
                    aria-label={t("shop.renew.price")}
                    aria-disabled={sending || progress.stars < SETTINGS.shop.renewalStars}
                    onClick={() => {
                      if (!sending && progress.stars >= SETTINGS.shop.renewalStars) void deal("renew", {});
                    }}
                  >
                    {t("shop.renew")} <b>{SETTINGS.shop.renewalStars} ★</b>
                  </button>
                )}
                special={Object.hasOwn(ITEMS, shop.legendary.item) ? {
                  item: shop.legendary.item,
                  tag: owned(shop, shop.legendary.item) ? "✓" : `${SETTINGS.gear.legendaryStars} ★`,
                  sheet: (
                    <Legendary
                      shop={shop}
                      player={player}
                      progress={progress}
                      sending={sending}
                      tried={Object.values(tried).includes(shop.legendary.item)}
                      onTry={tryOn}
                      onWear={(item) => void wear(item)}
                      onBuy={(item) => deal("buy", { item })}
                    />
                  ),
                } : null}
                tag={(item) => (owned(shop, item) ? "✓" : String(itemPrice(ITEMS[item]!) ?? 0))}
                facts={(item) => (owned(shop, item) ? [] : [t("fact.price", { coins: itemPrice(ITEMS[item]!) ?? 0 })])}
              >
                {(item, about) => {
                  const own = owned(shop, item);
                  if (own) return !own.worn && <Action about={about} busy={sending} onPress={() => void wear(item)}>{t("item.wear")}</Action>;
                  return (
                    <div className="actions">
                      <Action about={about} plain pressed={tried[ITEMS[item]!.slot] === item} onPress={() => tryOn(item)}>{t("item.try")}</Action>
                      <Action about={about} busy={sending} obstacle={short(itemPrice(ITEMS[item]!) ?? 0, progress)} onPress={() => void deal("buy", { item })}>
                        {t("item.buy")}
                      </Action>
                    </div>
                  );
                }}
              </Shelves>
            </>
          )}
        </ShopGate>
      </div>
      {open && (
        <Popup title={t("look.title")} onClose={() => setOpen(false)}>
          <Sheet player={player} slots={false} />
          <div className="panel">
            {refusal}
            <ShopGate shop={shop} known={known} onRetry={load}>
              {({ owned }, progress) => (
                <Locker owned={owned} player={player} progress={progress} deal={deal} sending={sending} empty={<p>{t("wardrobe.empty")}</p>} />
              )}
            </ShopGate>
          </div>
        </Popup>
      )}
    </main>
  );
}
