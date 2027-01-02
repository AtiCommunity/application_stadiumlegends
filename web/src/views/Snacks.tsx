import { useCallback, useId, useState, type ReactNode } from "react";
import type { Player } from "../../../server/src/api.ts";
import type { Food } from "../../../server/src/content/foods.ts";
import { dishPoints, drinkBonus, foodOf, foodPrice } from "../../../server/src/game/food.ts";
import { SKILL_OF } from "../../../server/src/game/skills.ts";
import type { Position } from "../../../server/src/look.ts";
import { FoodDrawing } from "../character/Food.tsx";
import { foodLine, foodName } from "../progress/names.ts";
import { Canteen } from "../character/Canteen.tsx";
import { Cook } from "../character/Sellers.tsx";
import { useLocale } from "../i18n/useLocale.tsx";
import { Action } from "../progress/Action.tsx";
import { PlayerSheet, Sheet, Told } from "../progress/PlayerSheet.tsx";
import { Renew } from "../progress/Renew.tsx";
import { ShopGate } from "../progress/ShopGate.tsx";
import { Stand } from "../progress/Stand.tsx";
import { useProgress } from "../progress/useProgress.tsx";
import { useShop } from "../progress/useShop.ts";
import { Refusal } from "../Refusal.tsx";
import { tierOf } from "../tiers.ts";
import { usePhone } from "../usePhone.ts";
import { useTitle } from "../useTitle.ts";
import { Wardrobe } from "./Wardrobe.tsx";

function effectOf(t: ReturnType<typeof useLocale>["t"], food: Food, position: Position): string {
  if (food.kind === "dish") return t("snacks.dish", { points: dishPoints(food), skill: t(`skill.${SKILL_OF[position][food.trait]}`) });
  const percent = Math.round(drinkBonus(food) * 100);
  return food.kind === "match" ? t("snacks.match", { percent, skill: t(`skill.${SKILL_OF[position][food.trait]}`) }) : t(`snacks.${food.kind}`, { percent });
}

/** What a product does, for how long and for how much. */
function FoodCard({ id, price, position, children }: { id: string; price: number; position: Position; children(about: string): ReactNode }) {
  const { t } = useLocale();
  const about = useId();
  const food = foodOf(id)!;
  return (
    <section className="choice item" aria-labelledby={about}>
      <h3 id={about}>{foodName(t, id)}</h3>
      <p className="hint">{foodLine(t, id)}</p>
      <p className="facts">
        <span>{effectOf(t, food, position)}</span>
        <span>{t(food.kind === "dish" ? "snacks.ever" : "snacks.week")}</span>
        <span>{t("fact.price", { coins: price })}</span>
      </p>
      {children(about)}
    </section>
  );
}

/** Dishes give points for good. Drinks help for a week, one of each kind at a time. */
export function Snacks({ player }: { player: Player }) {
  const { t, locale } = useLocale();
  const { known } = useProgress();
  const store = useShop();
  const phone = usePhone();
  const { shop, load, deal, sending, failure } = store;
  const [open, setOpen] = useState(false);
  const [looked, setLooked] = useState<string | null>(null);
  /** The drink wanted, and the one that it would replace. */
  const [replacing, setReplacing] = useState<{ id: string; before: string } | null>(null);
  useTitle(t("snacks.title"));
  const name = (id: string) => foodName(t, id);
  const eat = async (food: string) => {
    await deal("eat", { food });
    setReplacing(null);
  };
  const look = useCallback((id: string | null) => {
    setLooked(id);
    setReplacing(null);
  }, []);
  const dish = looked === null ? null : foodOf(looked);
  const sheet = {
    player,
    onLocker: () => setOpen(true),
    gain: dish?.kind === "dish" ? { [SKILL_OF[player.position][dish.trait]]: dishPoints(dish) } : undefined,
  };
  return (
    <main className={phone ? "shop snack-bar paged" : "closet shop snack-bar"}>
      <div className="intro">
        <h1>{t("snacks.title")}</h1>
        <p className="tagline">{t("snacks.text")}</p>
      </div>
      {phone ? <Told /> : <PlayerSheet {...sheet} />}
      <div className="panel">
        {!open && <Refusal failure={failure} />}
        <ShopGate shop={shop} known={known} onRetry={load}>
          {({ snacks, drinks, eaten }, progress) => {
            const costOf = (id: string) => foodPrice(foodOf(id)!, player.position, eaten);
            const missing = (id: string) => (costOf(id) > progress.coins ? t("obstacle.coins", { coins: costOf(id) - progress.coins }) : null);
            /** Eats it at once, or asks first when a drink would replace another. */
            const take = (id: string): boolean => {
              const { kind } = foodOf(id)!;
              const before = kind === "dish" ? undefined : drinks.find((drink) => foodOf(drink.id)!.kind === kind);
              if (before) setReplacing({ id, before: before.id });
              else void eat(id);
              return before === undefined;
            };
            const helped = drinks.length > 0 && (
              <p className="drinks">
                {drinks.map(({ id, until }) => t("food.current", {
                  food: name(id),
                  time: new Intl.DateTimeFormat(locale, { weekday: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(until)),
                })).join(" · ")}
              </p>
            );
            return (
              <>
                {!phone && helped}
                <Stand
                  items={snacks.items}
                  label={t("snacks.menu")}
                  customer={<>{helped}<Sheet {...sheet} /></>}
                  effect={(id) => effectOf(t, foodOf(id)!, player.position)}
                  name={name}
                  drawing={(id) => <FoodDrawing food={id} />}
                  kind={(id) => (foodOf(id)!.kind === "dish" ? "dish" : "drink")}
                  tag={(id) => String(costOf(id))}
                  seller={<Cook tier={tierOf(progress.popularity.level)} />}
                  setting={<Canteen tier={tierOf(progress.popularity.level)} />}
                  counter={<Renew free={snacks.freeRenewal} progress={progress} sending={sending} onPress={() => void deal("renew", { counter: "snacks" })} />}
                  onLook={look}
                  onDrop={(id) => missing(id) === null && take(id)}
                  busy={sending}
                >
                  {(id) => {
                    const food = foodOf(id)!;
                    return (
                      <FoodCard key={id} id={id} price={costOf(id)} position={player.position}>
                        {(about) => (replacing?.id === id ? (
                          <div className="actions" role="group" aria-label={t("food.replace")}>
                            <p role="status">{t("food.replace.text", { food: name(replacing.before) })}</p>
                            <button type="button" className="button plain" autoFocus onClick={() => setReplacing(null)}>{t("confirmation.cancel")}</button>
                            <button type="button" className="button" aria-disabled={sending} onClick={() => !sending && void eat(id)}>{t("food.replace.confirm")}</button>
                          </div>
                        ) : (
                          <div className="actions">
                            {phone && food.kind === "dish" && <Sheet {...sheet} slots={false} />}
                            <Action
                              about={about}
                              busy={sending}
                              obstacle={missing(id)}
                              onPress={() => take(id)}
                            >
                              {t(food.kind === "dish" ? "food.eat" : "food.drink")}
                            </Action>
                          </div>
                        ))}
                      </FoodCard>
                    );
                  }}
                </Stand>
              </>
            );
          }}
        </ShopGate>
      </div>
      {open && <Wardrobe player={player} store={store} onClose={() => setOpen(false)} />}
    </main>
  );
}
