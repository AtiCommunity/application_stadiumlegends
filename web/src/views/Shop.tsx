import { useCallback, useState } from "react";
import type { Player, Progress } from "../../../server/src/api.ts";
import { itemOf, itemPrice, type Outfit } from "../../../server/src/game/gear.ts";
import { SETTINGS } from "../../../server/src/game/settings.ts";
import { Confirmation } from "../account/Confirmation.tsx";
import { Boutique } from "../character/Boutique.tsx";
import { Seller } from "../character/Sellers.tsx";
import { useLocale } from "../i18n/useLocale.tsx";
import { Action } from "../progress/Action.tsx";
import { Renew } from "../progress/Renew.tsx";
import { Shelves } from "../progress/Shelves.tsx";
import { ShopGate } from "../progress/ShopGate.tsx";
import { PlayerSheet, Sheet, Told } from "../progress/PlayerSheet.tsx";
import { useProgress } from "../progress/useProgress.tsx";
import { useShop } from "../progress/useShop.ts";
import { Refusal } from "../Refusal.tsx";
import { tierOf } from "../tiers.ts";
import { usePhone } from "../usePhone.ts";
import { useTitle } from "../useTitle.ts";
import { Wardrobe } from "./Wardrobe.tsx";
import { itemName } from "../progress/names.ts";

const { legendaryStars } = SETTINGS.gear;

/** What an item costs, and what is missing to buy it. A legendary one is paid in stars. */
function usePrices() {
  const { t } = useLocale();
  const coinsOf = (item: string) => itemPrice(itemOf(item)!);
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
  const phone = usePhone();
  const [tried, setTried] = useState<Outfit>({});
  const [looked, setLooked] = useState<string | null>(null);
  /** The legendary item about to be bought: the stars never come back, so buying it asks twice. */
  const [asking, setAsking] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  useTitle(t("shop.title"));

  const tryOn = (item: string) => {
    const { slot } = itemOf(item)!;
    setTried(({ [slot]: before, ...rest }) => (before === item ? rest : { ...rest, [slot]: item }));
  };
  /** What is put on or bought replaces what is tried on in the same place, in the shop as in the locker. */
  const deal: typeof ask = async (...what) => {
    const agreed = await ask(...what);
    if (agreed && (what[0] === "wear" || what[0] === "buy")) setTried(({ [itemOf(what[1].item)!.slot]: _, ...rest }) => rest);
    return agreed;
  };
  const buy = async (item: string) => {
    await deal("buy", { item });
    setAsking(null);
  };
  const look = useCallback((item: string | null) => {
    setLooked(item);
    setAsking(null);
  }, []);
  /** On the player: bought and worn, unless something is missing or must be asked. */
  const drop = (item: string, progress: Progress): boolean => {
    if (prices.missing(item, progress) !== null) return false;
    if (itemPrice(itemOf(item)!) === null) {
      setAsking(item);
      return false;
    }
    void buy(item);
    return true;
  };

  const sheet = { player, outfit: { ...player.outfit, ...tried }, looked, onLocker: () => setOpen(true) };
  return (
    <main className={phone ? "shop paged" : "closet shop"}>
      <div className="intro">
        <h1>{t("shop.title")}</h1>
        <p className="tagline">{t("shop.text")}</p>
      </div>
      {phone ? <Told /> : <PlayerSheet {...sheet} />}
      <div className="panel">
        {!open && <Refusal failure={failure} />}
        <ShopGate shop={shop} known={known} onRetry={load}>
          {(shop, progress) => (
            <>
              {shop.items.length === 0 && <p>{t("shop.empty")}</p>}
              <Shelves
                items={shop.items}
                label={t("shop.title")}
                folder={t("shop.goods")}
                customer={<Sheet {...sheet} />}
                player={player}
                progress={progress}
                onLook={look}
                onDrop={(item) => drop(item, progress)}
                busy={sending}
                seller={<Seller tier={tierOf(progress.popularity.level)} />}
                setting={<Boutique tier={tierOf(progress.popularity.level)} />}
                counter={<Renew free={shop.freeRenewal} progress={progress} sending={sending} onPress={() => void deal("renew", { counter: "gear" })} />}
                tag={prices.tag}
                facts={(item) => [prices.price(item)]}
              >
                {(item, about) => (asking === item ? (
                  <Confirmation title={t("legendary.confirm")} confirm={t("legendary.confirm.yes", { stars: legendaryStars })} sending={sending} onConfirm={() => void buy(item)} onCancel={() => setAsking(null)}>
                    <p>{t("legendary.confirm.text", { item: itemName(t, item) })}</p>
                  </Confirmation>
                ) : (
                  <div className="actions">
                    {/* The card itself shows there what would change. */}
                    {phone ? <Sheet {...sheet} slots={false} /> : <Action about={about} plain pressed={tried[itemOf(item)!.slot] === item} onPress={() => tryOn(item)}>{t("item.try")}</Action>}
                    <Action about={about} busy={sending} obstacle={prices.missing(item, progress)} onPress={() => (itemPrice(itemOf(item)!) === null ? setAsking(item) : void buy(item))}>
                      {t("item.buy")}
                    </Action>
                  </div>
                ))}
              </Shelves>
            </>
          )}
        </ShopGate>
      </div>
      {open && <Wardrobe player={player} store={{ shop, load, deal, sending, failure }} onClose={() => setOpen(false)} />}
    </main>
  );
}
