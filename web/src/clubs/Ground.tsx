/** The ground of a club: its stadium, its staff, the board and the piggy bank. Like in the original game, each of them is pressed to open it. */
import type { Club } from "../../../server/src/api.ts";
import { may, type Upgrade } from "../../../server/src/game/club.ts";
import { Pitch } from "../character/Scene.tsx";
import { useLocale } from "../i18n/useLocale.tsx";
import { BoardIcon, CoinIcon, PencilIcon, StarIcon } from "../icons.tsx";
import { Crest } from "../matches/Crest.tsx";
import { Hanger } from "../matches/Jersey.tsx";
import { shirtOf } from "../matches/shirts.ts";
import { Words } from "../progress/Words.tsx";
import { Stadium } from "./Stadium.tsx";
import { Coach, Manager } from "./Staff.tsx";
import { stageOf } from "./stage.ts";

/** What grows on the pitch, for each look of the stadium. */
const TURFS = [0, 1, 1, 2, 2, 3, 3, 4, 4, 4, 5];

/** What opens from the ground: the board, the shirt, the piggy bank, the settings, or what can be improved. */
export type Spot = "edit" | "lineup" | "shirt" | "donation" | "stars" | Upgrade;

export function Ground({ club, dresses = false, onOpen }: { club: Club; /** The reader may change the shirt. */ dresses?: boolean; onOpen(spot: Spot): void }) {
  const { t, locale } = useLocale();
  const { inside, you } = club;
  const edits = you !== null && club.game === null && club.crest !== null && may(you.role, "edit");
  // In full in what opens: there is no room here for a fortune.
  const short = (amount: number) => new Intl.NumberFormat(locale, amount < 100_000 ? {} : { notation: "compact" }).format(amount);
  return (
    <div className="ground">
      <Pitch flag={false} turf={TURFS[stageOf(inside?.levels.stadium ?? 0)]!} />
      {/* Only the members know the levels. */}
      {inside
        ? <button type="button" className="stand" onClick={() => onOpen("stadium")}><Stadium level={inside.levels.stadium} label={t("ground.stadium", { level: inside.levels.stadium })} /></button>
        : <div className="stand"><Stadium level={0} label={null} /></div>}
      {inside && (
        <div className="staff">
          <Coach level={inside.levels.coach} label={t("ground.coach", { level: inside.levels.coach })} onPress={() => onOpen("coach")} />
          <Manager level={inside.levels.manager} label={t("ground.manager", { level: inside.levels.manager })} onPress={() => onOpen("manager")} />
        </div>
      )}
      {edits
        ? <button type="button" className="crest-button" aria-label={t("edit.open")} title={t("edit.open")} onClick={() => onOpen("edit")}><Crest design={club.crest} /><PencilIcon /></button>
        : <Crest design={club.crest} />}
      {club.words && <Words words={club.words} />}
      {inside && (
        <div className="spots">
          <button type="button" onClick={() => onOpen("lineup")}><BoardIcon /> <span className="label">{t("lineup.title")}</span></button>
          {dresses && <button type="button" onClick={() => onOpen("shirt")}><Hanger kit={shirtOf(club)} /> <span className="label">{t("shirt.title")}</span></button>}
          <button type="button" onClick={() => onOpen("donation")}><CoinIcon /> {short(inside.coins)} <span className="unseen">{t("money.title")}</span> <b aria-hidden="true">+</b></button>
          <button type="button" onClick={() => onOpen("stars")}><StarIcon /> {short(inside.stars)} <span className="unseen">{t("money.stars")}</span> <b aria-hidden="true">+</b></button>
        </div>
      )}
    </div>
  );
}
