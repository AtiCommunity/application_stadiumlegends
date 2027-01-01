import { useState } from "react";
import { FOODS } from "../../../server/src/content/foods.ts";
import { foodEffect } from "../../../server/src/game/food.ts";
import { Confirmation } from "../account/Confirmation.tsx";
import { Cook, Kitchen } from "../character/Sellers.tsx";
import type { MessageKey } from "../i18n/index.ts";
import { useLocale } from "../i18n/useLocale.tsx";
import { Choosing } from "../progress/Place.tsx";
import { ShopGate } from "../progress/ShopGate.tsx";
import { News, OutOfReach } from "../progress/Status.tsx";
import { useProgress } from "../progress/useProgress.tsx";
import { useShop } from "../progress/useShop.ts";
import { useTitle } from "../useTitle.ts";

/** What gives a lift before the matches. One food at a time. */
export function Snacks() {
  const { t, locale } = useLocale();
  const { known } = useProgress();
  const { shop, load, deal, sending, failure } = useShop();
  const [replacing, setReplacing] = useState<string | null>(null);
  useTitle(t("snacks.title"));
  const name = (id: string) => t(`food.${id}` as MessageKey);
  const eat = async (food: string) => {
    await deal("eat", { food });
    setReplacing(null);
  };
  return (
    <main className="place">
      <h1>{t("snacks.title")}</h1>
      <p className="hint">{t("snacks.text")}</p>
      {known === "unreachable" && <OutOfReach />}
      {typeof known === "object" && <News reward={known.progress.reward} />}
      {failure && <p className="failure" role="alert">{t(failure)}</p>}
      <ShopGate shop={shop} known={known} onRetry={load}>
        {({ food: eaten }, { popularity, coins }) => (
          <>
            {eaten && (
              <p className="reward">
                {t("food.current", {
                  food: name(eaten.id),
                  time: new Intl.DateTimeFormat(locale, { weekday: "long", hour: "numeric", minute: "2-digit" }).format(new Date(eaten.until)),
                })}
              </p>
            )}
            <div className="stage">
              <Kitchen />
              <Choosing
                heading={t("snacks.menu")}
                action={t("food.eat")}
                host={<Cook />}
                busy={sending}
                question={replacing !== null && eaten && (
                  <Confirmation
                    title={t("food.replace")}
                    confirm={t("food.replace.confirm")}
                    sending={sending}
                    onConfirm={() => void eat(replacing)}
                    onCancel={() => setReplacing(null)}
                  >
                    <p>{t("food.replace.text", { food: name(eaten.id) })}</p>
                  </Confirmation>
                )}
                choices={Object.entries(FOODS).filter(([, food]) => food.level <= popularity.level).map(([id, food]) => {
                  const { price, bonus } = foodEffect(food);
                  return {
                    id,
                    name: name(id),
                    text: t(`food.${id}.line` as MessageKey),
                    facts: [
                      [t("snacks.effect"), t("fact.food", { percent: Math.round(bonus * 100), skill: t(`skill.${food.skill}`) })],
                      [t("snacks.lasts"), t("snacks.day")],
                      [t("sheet.price"), t("sheet.coins", { coins: price })],
                    ],
                    obstacle: price > coins ? t("obstacle.coins", { coins: price - coins }) : null,
                    onStart: () => (eaten ? setReplacing(id) : void eat(id)),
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
