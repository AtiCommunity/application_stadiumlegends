import { useState } from "react";
import type { Player, Progress, Shop as ShopState } from "../../../server/src/api.ts";
import { FOODS } from "../../../server/src/content/foods.ts";
import { ITEMS } from "../../../server/src/content/items.ts";
import { foodEffect } from "../../../server/src/game/food.ts";
import { itemPrice, type Outfit } from "../../../server/src/game/gear.ts";
import { Confirmation } from "../account/Confirmation.tsx";
import { Character } from "../character/Character.tsx";
import { Scene } from "../character/Scene.tsx";
import type { MessageKey } from "../i18n/index.ts";
import { useLocale } from "../i18n/useLocale.tsx";
import { Action } from "../progress/Action.tsx";
import { ItemCard } from "../progress/ItemCard.tsx";
import { ShopGate } from "../progress/ShopGate.tsx";
import { Status } from "../progress/Status.tsx";
import { useProgress } from "../progress/useProgress.tsx";
import { useShop } from "../progress/useShop.ts";
import { useTitle } from "../useTitle.ts";

type Deal = ReturnType<typeof useShop>["deal"];

/** Says how many coins are missing. */
function useShort() {
  const { t } = useLocale();
  return (price: number, progress: Progress) => (price > progress.coins ? t("obstacle.coins", { coins: price - progress.coins }) : null);
}

function Foods({ shop, progress, deal, sending }: { shop: ShopState; progress: Progress; deal: Deal; sending: boolean }) {
  const { t, locale } = useLocale();
  const [replacing, setReplacing] = useState<string | null>(null);
  const short = useShort();
  const name = (id: string) => t(`food.${id}` as MessageKey);
  const eat = async (food: string) => {
    await deal("eat", { food });
    setReplacing(null);
  };
  return (
    <>
      <h2>{t("shop.foods")}</h2>
      <p className="hint">{t("shop.foods.text")}</p>
      {shop.food && (
        <p className="reward">
          {t("food.current", {
            food: name(shop.food.id),
            time: new Intl.DateTimeFormat(locale, { weekday: "long", hour: "numeric", minute: "2-digit" }).format(new Date(shop.food.until)),
          })}
        </p>
      )}
      <ul className="choices">
        {Object.entries(FOODS).filter(([, food]) => food.level <= progress.popularity.level).map(([id, food]) => {
          const { price, bonus } = foodEffect(food);
          return (
            <li className="choice" key={id}>
              <h3 id={`food-${id}`}>{name(id)}</h3>
              <p className="hint">{t(`food.${id}.line` as MessageKey)}</p>
              <p className="facts">
                <span>{t("fact.food", { percent: Math.round(bonus * 100), skill: t(`skill.${food.skill}`) })}</span>
                <span>{t("fact.price", { coins: price })}</span>
              </p>
              {replacing === id && shop.food ? (
                <Confirmation
                  title={t("food.replace")}
                  confirm={t("food.replace.confirm")}
                  sending={sending}
                  onConfirm={() => void eat(id)}
                  onCancel={() => setReplacing(null)}
                >
                  <p>{t("food.replace.text", { food: name(shop.food.id) })}</p>
                </Confirmation>
              ) : (
                <Action about={`food-${id}`} obstacle={short(price, progress)} busy={sending} onPress={() => (shop.food ? setReplacing(id) : void eat(id))}>
                  {t("food.eat")}
                </Action>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}

export function Shop({ player }: { player: Player }) {
  const { t } = useLocale();
  const { known } = useProgress();
  const { shop, load, deal, sending, failure } = useShop();
  const short = useShort();
  const [tried, setTried] = useState<Outfit>({});
  useTitle(t("shop.title"));

  const tryOn = (item: string) => {
    const { slot } = ITEMS[item]!;
    setTried(({ [slot]: before, ...rest }) => (before === item ? rest : { ...rest, [slot]: item }));
  };
  const wear = async (item: string) => {
    if (await deal("wear", { item, worn: true })) setTried(({ [ITEMS[item]!.slot]: _, ...rest }) => rest);
  };

  return (
    <main className="studio">
      <div className="intro">
        <h1>{t("shop.title")}</h1>
        <p className="tagline">{t("shop.text")}</p>
      </div>
      <Status />
      <Scene>
        <Character look={player.look} outfit={{ ...player.outfit, ...tried }} label={player.nickname} />
      </Scene>
      <div className="panel">
        {failure && <p className="failure" role="alert">{t(failure)}</p>}
        <ShopGate shop={shop} known={known} onRetry={load}>
          {(shop, progress) => (
            <>
              {shop.items.length === 0 && <p>{t("shop.empty")}</p>}
              <ul className="choices">
                {shop.items.map((item) => {
                  const own = shop.owned.find((candidate) => candidate.item === item);
                  const price = itemPrice(ITEMS[item]!) ?? 0;
                  return (
                    <ItemCard key={item} item={item} player={player} progress={progress} facts={own ? [] : [t("fact.price", { coins: price })]}>
                      {(about) => (own ? !own.worn && (
                        <Action about={about} busy={sending} onPress={() => void wear(item)}>{t("item.wear")}</Action>
                      ) : (
                        <div className="actions">
                          <Action about={about} plain pressed={tried[ITEMS[item]!.slot] === item} onPress={() => tryOn(item)}>{t("item.try")}</Action>
                          <Action about={about} busy={sending} obstacle={short(price, progress)} onPress={() => void deal("buy", { item })}>
                            {t("item.buy")}
                          </Action>
                        </div>
                      ))}
                    </ItemCard>
                  );
                })}
              </ul>
              <Foods shop={shop} progress={progress} deal={deal} sending={sending} />
            </>
          )}
        </ShopGate>
      </div>
    </main>
  );
}
