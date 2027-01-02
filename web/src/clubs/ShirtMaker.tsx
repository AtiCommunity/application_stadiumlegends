import { useState, type SyntheticEvent } from "react";
import type { Club, Player } from "../../../server/src/api.ts";
import { SHIRT_COLOURS, SHIRT_PATTERNS, type ShirtDesign } from "../../../server/src/content/clubs.ts";
import { may } from "../../../server/src/game/club.ts";
import { Character } from "../character/Character.tsx";
import { Scene } from "../character/Scene.tsx";
import { useLocale } from "../i18n/useLocale.tsx";
import { Hanger } from "../matches/Jersey.tsx";
import { shirtOf, shirtOn } from "../matches/shirts.ts";
import type { Acting } from "./useClub.tsx";

/** The president, and the members they chose. */
export function mayDress({ game, you, inside, people }: Club, nickname: string): boolean {
  return game === null && you !== null && inside !== null
    && (may(you.role, "edit") || people.some((person) => person.nickname === nickname && inside.tailors.includes(person.id)));
}

const WHITE = SHIRT_COLOURS.length - 2;

/** In place of the ground, as in the original game. The player tries the shirt on. */
export function ShirtMaker({ club, player, act, sending, onClose }: Acting & { club: Club; player: Player; onClose(): void }) {
  const { t } = useLocale();
  const [shirt, setShirt] = useState<ShirtDesign>(club.shirt ?? { pattern: "plain", colours: club.crest?.colours ?? 0, trim: WHITE });
  const save = async (event: SyntheticEvent) => {
    event.preventDefault();
    if (await act("PUT", "/api/club/shirt", { shirt })) onClose();
  };
  const row = (part: keyof ShirtDesign, at: number, count: number, turn: (to: number) => Partial<ShirtDesign>, said: string) => {
    const name = t(`shirt.${part}`);
    const go = (step: number) => setShirt({ ...shirt, ...turn((at + step + count) % count) });
    return (
      <li>
        <button type="button" className="arrow" aria-label={t("look.previous", { feature: name })} onClick={() => go(-1)}>◀</button>
        <span>{name}<output aria-live="polite">{said}</output></span>
        <button type="button" className="arrow" aria-label={t("look.next", { feature: name })} onClick={() => go(1)}>▶</button>
      </li>
    );
  };
  const colour = (part: "colours" | "trim") => row(part, shirt[part], SHIRT_COLOURS.length, (to) => ({ [part]: to }), `${shirt[part] + 1} / ${SHIRT_COLOURS.length}`);
  const kit = shirtOf({ ...club, shirt });
  return (
    <form className="shirt-maker" aria-labelledby="shirt" onSubmit={(event) => void save(event)}>
      <header>
        <h2 id="shirt">{t("shirt.title")}</h2>
        <button type="submit" className="button" aria-disabled={sending}>{t("shirt.save")}</button>
        <button type="button" className="button plain" aria-label={t("popup.close")} title={t("popup.close")} onClick={onClose}>✕</button>
      </header>
      <Scene>
        <Hanger kit={kit} />
        <Character look={player.look} shirt={{ ...shirtOn(player), ...kit }} label={player.nickname} />
      </Scene>
      <ul className="features">
        {row("pattern", SHIRT_PATTERNS.indexOf(shirt.pattern), SHIRT_PATTERNS.length, (to) => ({ pattern: SHIRT_PATTERNS[to]! }), t(`shirt.pattern.${shirt.pattern}`))}
        {colour("colours")}
        {colour("trim")}
      </ul>
    </form>
  );
}
