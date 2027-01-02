/** The ground of a club: its stadium, its staff, its shirt, its line-up, its crest and its piggy bank. As in the original game, each of them stands in the picture and is pressed to open it. */
import type { Club } from "../../../server/src/api.ts";
import { may, type Upgrade } from "../../../server/src/game/club.ts";
import { Pitch } from "../character/Scene.tsx";
import { useLocale } from "../i18n/useLocale.tsx";
import { CoinIcon, StarIcon } from "../icons.tsx";
import { shirtOf } from "../matches/shirts.ts";
import { Words } from "../progress/Words.tsx";
import { CrestBoard, Fence, FlipChart } from "./Props.tsx";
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
  // Only the members know the levels: a visitor sees the first look.
  const level = inside?.levels.stadium ?? 0;
  // In full in what opens: there is no room here for a fortune.
  const short = (amount: number) => new Intl.NumberFormat(locale, amount < 100_000 ? {} : { notation: "compact" }).format(amount);
  return (
    <div className="ground">
      <Pitch flag={false} turf={TURFS[stageOf(level)]!} />
      {inside
        ? <button type="button" className="stand" onClick={() => onOpen("stadium")}><Stadium level={level} label={t("ground.stadium", { level })} /></button>
        : <div className="stand"><Stadium level={0} label={null} /></div>}
      {/* From the back of the picture to the front. */}
      {edits
        ? <button type="button" className="crest-board" onClick={() => onOpen("edit")}><CrestBoard crest={club.crest} level={level} /><span className="name">{t("edit.open")}</span></button>
        : club.crest && <div className="crest-board"><CrestBoard crest={club.crest} level={level} /></div>}
      {inside && (
        <>
          <Manager level={inside.levels.manager} label={t("ground.manager", { level: inside.levels.manager })} onPress={() => onOpen("manager")} />
          <Coach level={inside.levels.coach} label={t("ground.coach", { level: inside.levels.coach })} onPress={() => onOpen("coach")} />
        </>
      )}
      {dresses
        ? <button type="button" className="fence" onClick={() => onOpen("shirt")}><Fence kit={shirtOf(club)} level={level} /><span className="name">{t("shirt.title")}</span></button>
        : <div className="fence"><Fence kit={shirtOf(club)} level={level} /></div>}
      {inside && (
        <>
          <div className="purses">
            <button type="button" onClick={() => onOpen("donation")}>{short(inside.coins)} <CoinIcon /> <span className="unseen">{t("money.title")}</span> <b aria-hidden="true">+</b></button>
            <button type="button" onClick={() => onOpen("stars")}>{short(inside.stars)} <StarIcon /> <span className="unseen">{t("money.stars")}</span> <b aria-hidden="true">+</b></button>
          </div>
          <button type="button" className="flip-chart" onClick={() => onOpen("lineup")}><FlipChart level={level} /><span className="name">{t("lineup.title")}</span></button>
        </>
      )}
      {club.words && <Words words={club.words} />}
    </div>
  );
}
