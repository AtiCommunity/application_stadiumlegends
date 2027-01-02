import { useState } from "react";
import { randomLook } from "../../../server/src/look.ts";
import { Character } from "../character/Character.tsx";
import { Scene } from "../character/Scene.tsx";
import { useLocale } from "../i18n/useLocale.tsx";

/** Someone to look at beside the forms of the account, on a computer. Decoration only, and never the same. */
export function Company() {
  const { t } = useLocale();
  const [look] = useState(() => randomLook(Math.random));
  return (
    <>
      <div className="company" aria-hidden="true"><Scene><Character look={look} label="" /></Scene></div>
      <img className="company-logo" src="/logo.svg" width="876" height="751" alt={t("app.name")} />
    </>
  );
}
