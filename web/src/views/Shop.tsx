import { useState } from "react";
import type { Player, Progress, Shop as ShopState } from "../../../server/src/api.ts";
import { ITEMS } from "../../../server/src/content/items.ts";
import { itemPrice, type Outfit } from "../../../server/src/game/gear.ts";
import { SETTINGS } from "../../../server/src/game/settings.ts";
import { Confirmation } from "../account/Confirmation.tsx";
import { Seller } from "../character/Sellers.tsx";
import type { MessageKey } from "../i18n/index.ts";
import { useLocale } from "../i18n/useLocale.tsx";
import { Popup } from "../Popup.tsx";
import { Action } from "../progress/Action.tsx";
import { Locker } from "../progress/Locker.tsx";
import { Renew } from "../progress/Renew.tsx";
import { Shelves } from "../progress/Shelves.tsx";
import { ShopGate } from "../progress/ShopGate.tsx";
import { PlayerSheet, Sheet } from "../progress/PlayerSheet.tsx";
import { useProgress } from "../progress/useProgress.tsx";
import { useShop } from "../progress/useShop.ts";
import { useTitle } from "../useTitle.ts";

const owned = (shop: ShopState, item: string) => shop.owned.find((candidate) => candidate.item === item);

const { legendaryStars } = SETTINGS.gear;

/** What an item costs, and what is missing to buy it. A legendary one is paid in stars. */
function usePrices() {
  const { t } = useLocale();
  const coinsOf = (item: string) => itemPrice(ITEMS[item]!);
  return {
    tag: (item: string) => String(coinsOf(item) ?? `${legendaryStars} ★`),
    price: (item: string) => {
      const coins = coinsOf(item);
      return coins === null ? t("legendary.price", { stars: legendaryStars }) : t("fact.price", { coins });
    },
    missing: (item: string, { coins, stars }: Progress) => {
      const price = coinsOf(item);
      if (price !== null) return price > coins ? t("obstacle.coins", { coins: price - coins }) : null;
      const short = legendaryStars - stars;
      return short > 0 ? t(short > 1 ? "legendary.short" : "legendary.short.one", { stars: short }) : null;
    },
  };
}

export function Shop({ player }: { player: Player }) {
  const { t } = useLocale();
  const { known } = useProgress();
  const { shop, load, deal: ask, sending, failure } = useShop();
  const prices = usePrices();
  const [tried, setTried] = useState<Outfit>({});
  const [looked, setLooked] = useState<string | null>(null);
  /** The legendary item about to be bought: it is never taken back, so buying it asks twice. */
  const [asking, setAsking] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  useTitle(t("shop.title"));

  const tryOn = (item: string) => {
    const { slot } = ITEMS[item]!;
    setTried(({ [slot]: before, ...rest }) => (before === item ? rest : { ...rest, [slot]: item }));
  };
  /** What is put on or bought replaces what is tried on in the same place, in the shop as in the locker. */
  const deal: typeof ask = async (...what) => {
    const agreed = await ask(...what);
    if (agreed && (what[0] === "wear" || what[0] === "buy")) setTried(({ [ITEMS[what[1].item]!.slot]: _, ...rest }) => rest);
    return agreed;
  };
  const wear = (item: string) => deal("wear", { item, worn: true });
  const buy = async (item: string) => {
    await deal("buy", { item });
    setAsking(null);
  };
  const look = (item: string) => {
    setLooked(item);
    setAsking(null);
  };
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
              {shop.items.length === 0 && <p>{t("shop.empty")}</p>}
              <Shelves
                items={shop.items}
                keeps={(item) => owned(shop, item) !== undefined}
                label={t("shop.title")}
                player={player}
                progress={progress}
                onLook={look}
                seller={<Seller />}
                counter={<Renew free={shop.freeRenewal} progress={progress} sending={sending} onPress={() => void deal("renew", { counter: "gear" })} />}
                tag={prices.tag}
                facts={(item) => (owned(shop, item) ? [] : [prices.price(item)])}
              >
                {(item, about) => {
                  const own = owned(shop, item);
                  if (own) return !own.worn && <Action about={about} busy={sending} onPress={() => void wear(item)}>{t("item.wear")}</Action>;
                  if (asking === item) {
                    return (
                      <Confirmation title={t("legendary.confirm")} confirm={t("legendary.confirm.yes", { stars: legendaryStars })} sending={sending} onConfirm={() => void buy(item)} onCancel={() => setAsking(null)}>
                        <p>{t("legendary.confirm.text", { item: t(`item.${item}` as MessageKey) })}</p>
                      </Confirmation>
                    );
                  }
                  return (
                    <div className="actions">
                      <Action about={about} plain pressed={tried[ITEMS[item]!.slot] === item} onPress={() => tryOn(item)}>{t("item.try")}</Action>
                      <Action about={about} busy={sending} obstacle={prices.missing(item, progress)} onPress={() => (itemPrice(ITEMS[item]!) === null ? setAsking(item) : void buy(item))}>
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
