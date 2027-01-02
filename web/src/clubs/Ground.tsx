/** The ground of a club: its stadium, its staff, its shirt, its line-up, its crest and its piggy bank. As in the original game, each of them stands in the picture and is pressed to open it. */
import type { Club } from "../../../server/src/api.ts";
import { may, type Upgrade } from "../../../server/src/game/club.ts";
import { useLocale } from "../i18n/useLocale.tsx";
import { CoinIcon, StarIcon } from "../icons.tsx";
import { shirtOf } from "../matches/shirts.ts";
import { Words } from "../progress/Words.tsx";
import { Field } from "./Field.tsx";
import { CrestBoard, Fence, FlipChart } from "./Props.tsx";
import { Stadium } from "./Stadium.tsx";
import { Coach, Manager } from "./Staff.tsx";
import { shownLevels, stageOf } from "./stage.ts";

/** What opens from the ground: the board, the shirt, the piggy bank, the settings, or what can be improved. */
export type Spot = "edit" | "lineup" | "shirt" | "donation" | "stars" | Upgrade;

export function Ground({ club, dresses = false, onOpen }: { club: Club; /** The reader may change the shirt. */ dresses?: boolean; onOpen(spot: Spot): void }) {
  const { t, locale } = useLocale();
  const { inside, you } = club;
  const edits = you !== null && club.game === null && club.crest !== null && may(you.role, "edit");
  const { stadium: level, coach, manager } = shownLevels(club);
  // A visitor is not told the levels of a club run by the game: nobody builds it.
  const told = inside !== null || club.game === null;
  const name = (upgrade: Upgrade) => (told ? t(`ground.${upgrade}`, { level: club.levels[upgrade] }) : t(`upgrade.${upgrade}`));
  const opens = (upgrade: Upgrade) => (told ? () => onOpen(upgrade) : undefined);
  // In full in what opens: there is no room here for a fortune.
  const short = (amount: number) => new Intl.NumberFormat(locale, amount < 10_000 ? {} : { notation: "compact" }).format(amount);
  return (
    <div className="ground">
      <Field stage={stageOf(level)} />
      {told
        ? <button type="button" className="stand" onClick={opens("stadium")}><Stadium level={level} label={name("stadium")} /></button>
        : <div className="stand"><Stadium level={level} label={name("stadium")} /></div>}
      {/* From the back of the picture to the front. */}
      {edits
        ? <button type="button" className="crest-board" onClick={() => onOpen("edit")}><CrestBoard crest={club.crest} level={level} /><span className="name">{t("edit.open")}</span></button>
        : club.crest && <div className="crest-board"><CrestBoard crest={club.crest} level={level} /></div>}
      <Manager level={manager} label={name("manager")} onPress={opens("manager")} />
      <Coach level={coach} label={name("coach")} onPress={opens("coach")} />
      {dresses
        ? <button type="button" className="fence" onClick={() => onOpen("shirt")}><Fence kit={shirtOf(club)} level={level} /><span className="name">{t("shirt.title")}</span></button>
        : <div className="fence"><Fence kit={shirtOf(club)} level={level} /></div>}
      {inside && (
        <div className="purses">
          <button type="button" onClick={() => onOpen("donation")}>{short(inside.coins)} <CoinIcon /> <span className="unseen">{t("money.title")}</span> <b aria-hidden="true">+</b></button>
          <button type="button" onClick={() => onOpen("stars")}>{short(inside.stars)} <StarIcon /> <span className="unseen">{t("money.stars")}</span> <b aria-hidden="true">+</b></button>
        </div>
      )}
      <button type="button" className="flip-chart" onClick={() => onOpen("lineup")}><FlipChart level={level} /><span className="name">{t("lineup.title")}</span></button>
      {club.words && <Words words={club.words} />}
    </div>
  );
}
