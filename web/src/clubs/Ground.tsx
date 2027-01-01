/** The ground of a club: its stand, its staff, and ways to the board and to the piggy bank. */
import type { Club, Player } from "../../../server/src/api.ts";
import type { Look } from "../../../server/src/look.ts";
import { Character } from "../character/Character.tsx";
import { INK, Shape } from "../character/ink.tsx";
import { Pitch } from "../character/Scene.tsx";
import { useLocale } from "../i18n/useLocale.tsx";
import { BoardIcon, CoinIcon } from "../icons.tsx";
import { Crest } from "../matches/Crest.tsx";

const COACH: Look = { skin: 4, head: 2, eyes: 3, nose: 2, mouth: 0, ears: 2, hair: 0, hairColor: 0, facialHair: 1 };
const MANAGER: Look = { skin: 1, head: 3, eyes: 1, nose: 5, mouth: 5, ears: 1, hair: 7, hairColor: 5, facialHair: 0 };

/** One more row every four levels, up to six. */
const rowsOf = (stadium: number) => 1 + Math.min(5, Math.floor(stadium / 4));

function Stand({ rows }: { rows: number }) {
  const height = 30 + rows * 38;
  return (
    <svg className="stand" viewBox={`0 ${-height} 600 ${height + 4}`} aria-hidden="true">
      <Shape d={`M20 0V${-height + 8}H580V0Z`} fill="#8f9bb0" shade={`M420 4V${-height}H600V4Z`} />
      {Array.from({ length: rows }, (_, row) => (
        <g key={row} transform={`translate(0 ${-14 - row * 38})`}>
          <path d="M34 0H566" stroke={INK} strokeWidth="4" />
          {Array.from({ length: 13 }, (_, seat) => (
            <path key={seat} d={`M${48 + seat * 40} -3v-20q12 -8 24 0v20Z`} fill={(row + seat) % 3 ? "#ff5a4d" : "#ffcf33"} stroke={INK} strokeWidth="3" />
          ))}
        </g>
      ))}
    </svg>
  );
}

/** The sheets are further down the page. */
const goTo = (id: string) => document.getElementById(id)?.scrollIntoView?.({ block: "start" });

export function Ground({ club, player }: { club: Club; player: Player }) {
  const { t, locale } = useLocale();
  const { inside } = club;
  return (
    <div className="ground">
      <Pitch />
      <Stand rows={rowsOf(inside?.levels.stadium ?? 0)} />
      <div className="staff">
        {inside && inside.levels.coach > 0 && <Character look={COACH} outfit={{ shirt: "itchy-jumper", accessory: "alarm-clock" }} label={t("upgrade.coach")} />}
        {club.you && <Character look={player.look} outfit={player.outfit} label={player.nickname} />}
        {inside && inside.levels.manager > 0 && <Character look={MANAGER} outfit={{ shirt: "printed-tuxedo", accessory: "office-tie" }} label={t("upgrade.manager")} />}
      </div>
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
