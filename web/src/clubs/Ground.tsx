/** The ground of a club: its stadium, its staff, and ways to the board and to the piggy bank. */
import type { Club } from "../../../server/src/api.ts";
import { Pitch } from "../character/Scene.tsx";
import { useLocale } from "../i18n/useLocale.tsx";
import { BoardIcon, CoinIcon } from "../icons.tsx";
import { Crest } from "../matches/Crest.tsx";
import { Stadium } from "./Stadium.tsx";
import { Coach, Manager } from "./Staff.tsx";

/** The sheets are further down the page. */
const goTo = (id: string) => document.getElementById(id)?.scrollIntoView?.({ block: "start" });

export function Ground({ club }: { club: Club }) {
  const { t, locale } = useLocale();
  const { inside } = club;
  return (
    <div className="ground">
      <Pitch flag={false} />
      {/* Only the members know the levels. */}
      <Stadium level={inside?.levels.stadium ?? 0} label={inside ? t("ground.stadium", { level: inside.levels.stadium }) : null} />
      {inside && (
        <div className="staff">
          <Coach level={inside.levels.coach} label={t("ground.coach", { level: inside.levels.coach })} />
          <Manager level={inside.levels.manager} label={t("ground.manager", { level: inside.levels.manager })} />
        </div>
      )}
      <Crest design={club.crest} />
      {inside && (
        <div className="spots">
          <button type="button" onClick={() => goTo("lineup")}><BoardIcon /> {t("lineup.title")}</button>
          <button type="button" onClick={() => goTo("money")}><CoinIcon /> {new Intl.NumberFormat(locale).format(inside.coins)} <span className="unseen">{t("money.title")}</span></button>
        </div>
      )}
    </div>
  );
}
