/** The ground of a club: its stadium, its staff, and ways to the board and to the piggy bank. */
import type { Club } from "../../../server/src/api.ts";
import { Pitch } from "../character/Scene.tsx";
import { useLocale } from "../i18n/useLocale.tsx";
import { BoardIcon, CoinIcon } from "../icons.tsx";
import { Crest } from "../matches/Crest.tsx";
import { Stadium } from "./Stadium.tsx";
import { Coach, Manager } from "./Staff.tsx";
import { stageOf } from "./stage.ts";

/** What grows on the pitch, for each look of the stadium. */
const TURFS = [0, 1, 1, 2, 2, 3, 3, 4, 4, 4, 5];

export function Ground({ club, onOpen }: { club: Club; onOpen(page: "lineup" | "money"): void }) {
  const { t, locale } = useLocale();
  const { inside } = club;
  return (
    <div className="ground">
      <Pitch flag={false} turf={TURFS[stageOf(inside?.levels.stadium ?? 0)]!} />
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
          <button type="button" onClick={() => onOpen("lineup")}><BoardIcon /> {t("lineup.title")}</button>
          <button type="button" onClick={() => onOpen("money")}><CoinIcon /> {new Intl.NumberFormat(locale).format(inside.coins)} <span className="unseen">{t("money.title")}</span></button>
        </div>
      )}
    </div>
  );
}
