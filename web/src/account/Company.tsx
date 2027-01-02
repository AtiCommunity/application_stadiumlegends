import { useState } from "react";
import type { Outfit } from "../../../server/src/game/gear.ts";
import { randomLook, type Look } from "../../../server/src/look.ts";
import { Character } from "../character/Character.tsx";
import { Scene } from "../character/Scene.tsx";
import { useLocale } from "../i18n/useLocale.tsx";

/** Someone to look at beside a form. Decoration only. */
export const Beside = ({ look, outfit }: { look: Look; outfit?: Outfit }) => (
  <div className="company" aria-hidden="true"><Scene><Character look={look} outfit={outfit} label="" /></Scene></div>
);

/** Beside the forms of a visitor: never the same person, under the name of the game. */
export function Company() {
  const { t } = useLocale();
  const [look] = useState(() => randomLook(Math.random));
  return (
    <>
      <Beside look={look} />
      <picture className="company-logo">
        <source media="(width >= 768px) and (height >= 480px) and (orientation: landscape)" srcSet="/logo.svg" width="876" height="751" />
        <img src="/logo-small.svg" width="876" height="354" alt={t("app.name")} />
      </picture>
    </>
  );
}
