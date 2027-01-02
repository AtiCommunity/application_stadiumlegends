import { useState } from "react";
import { FOODS, type Food } from "../../../server/src/content/foods.ts";
import { dishPoints, drinkBonus, foodPrice } from "../../../server/src/game/food.ts";
import { Confirmation } from "../account/Confirmation.tsx";
import { Cook, Kitchen } from "../character/Sellers.tsx";
import type { MessageKey } from "../i18n/index.ts";
import { useLocale } from "../i18n/useLocale.tsx";
import { Choosing } from "../progress/Place.tsx";
import { Renew } from "../progress/Renew.tsx";
import { ShopGate } from "../progress/ShopGate.tsx";
import { News, OutOfReach } from "../progress/Status.tsx";
import { useProgress } from "../progress/useProgress.tsx";
import { useShop } from "../progress/useShop.ts";
import { useTitle } from "../useTitle.ts";

/** Dishes give points for good. Drinks help for a day, one of each kind at a time. */
export function Snacks() {
  const { t, locale } = useLocale();
  const { known } = useProgress();
  const { shop, load, deal, sending, failure } = useShop();
  /** The drink wanted, and the one that it would replace. */
  const [replacing, setReplacing] = useState<{ id: string; before: string } | null>(null);
  useTitle(t("snacks.title"));
  const name = (id: string) => t(`food.${id}` as MessageKey);
  const eat = async (food: string) => {
    await deal("eat", { food });
    setReplacing(null);
  };
  const effect = (food: Food): string => {
    if (food.kind === "dish") return t("snacks.dish", { points: dishPoints(food), skill: t(`skill.${food.skill}`) });
    const percent = Math.round(drinkBonus(food) * 100);
    return food.kind === "match" ? t("snacks.match", { percent, skill: t(`skill.${food.skill}`) }) : t(`snacks.${food.kind}`, { percent });
  };
  return (
    <main className="place snack-bar">
      <h1>{t("snacks.title")}</h1>
      {known === "unreachable" && <OutOfReach />}
      {typeof known === "object" && <News reward={known.progress.reward} />}
      {failure && <p className="failure" role="alert">{t(failure)}</p>}
      <ShopGate shop={shop} known={known} onRetry={load}>
        {({ snacks, drinks, eaten }, progress) => (
          <>
            {drinks.length === 0 ? <p className="hint">{t("snacks.text")}</p> : (
              <p className="drinks">
                {drinks.map(({ id, until }) => t("food.current", {
                  food: name(id),
                  time: new Intl.DateTimeFormat(locale, { weekday: "short", hour: "numeric", minute: "2-digit" }).format(new Date(until)),
                })).join(" · ")}
              </p>
            )}
            <div className="stage">
              <Kitchen />
              <Choosing
                heading={t("snacks.menu")}
                action={t("food.eat")}
                host={<Cook />}
                busy={sending}
                remark={<Renew progress={progress} sending={sending} onPress={() => void deal("renew", { counter: "snacks" })} />}
                question={replacing !== null && (
                  <Confirmation
                    title={t("food.replace")}
                    confirm={t("food.replace.confirm")}
                    sending={sending}
                    onConfirm={() => void eat(replacing.id)}
                    onCancel={() => setReplacing(null)}
                  >
                    <p>{t("food.replace.text", { food: name(replacing.before) })}</p>
                  </Confirmation>
                )}
                choices={snacks.items.map((id) => {
                  const food = FOODS[id]!;
                  const price = foodPrice(food, eaten);
                  const before = food.kind === "dish" ? undefined : drinks.find((drink) => FOODS[drink.id]!.kind === food.kind);
                  return {
                    id,
                    name: name(id),
                    text: t(`food.${id}.line` as MessageKey),
                    facts: [
                      [t("snacks.effect"), effect(food)],
                      [t("snacks.lasts"), t(food.kind === "dish" ? "snacks.ever" : "snacks.day")],
                      [t("sheet.price"), t("sheet.coins", { coins: price })],
                    ],
                    action: food.kind === "dish" ? undefined : t("food.drink"),
                    obstacle: price > progress.coins ? t("obstacle.coins", { coins: price - progress.coins }) : null,
                    onStart: () => (before ? setReplacing({ id, before: before.id }) : void eat(id)),
                  };
                })}
              />
            </div>
          </>
        )}
      </ShopGate>
    </main>
  );
}
