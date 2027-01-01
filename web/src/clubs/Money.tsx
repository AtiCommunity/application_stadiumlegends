import { useState } from "react";
import type { Club } from "../../../server/src/api.ts";
import { clubBonus, may, UPGRADES } from "../../../server/src/game/club.ts";
import { SETTINGS } from "../../../server/src/game/settings.ts";
import { useLocale } from "../i18n/useLocale.tsx";
import { Action } from "../progress/Action.tsx";
import { useProgress } from "../progress/useProgress.tsx";
import type { Acting } from "./useClub.tsx";

const { minDonation, upgrades } = SETTINGS.club;

interface MoneyProps extends Acting {
  club: Club;
  inside: NonNullable<Club["inside"]>;
}

/** Everyone may give. */
function Donate({ act, sending }: Acting) {
  const { t } = useLocale();
  const { known, refresh } = useProgress();
  const [typed, setTyped] = useState("50");
  if (typeof known === "string") return null;
  const { coins } = known.progress;
  const gift = Number(typed);
  const obstacle = !Number.isInteger(gift) || gift < minDonation
    ? t("donate.minimum", { coins: minDonation })
    : gift > coins ? t("obstacle.coins", { coins: gift - coins }) : null;
  const give = async () => {
    await act("POST", "/api/club/donate", { coins: gift });
    await refresh();
  };
  return (
    <div className="donate">
      <div className="field">
        <label htmlFor="donation" id="donate">{t("donate.label")}</label>
        <input id="donation" type="number" inputMode="numeric" min={minDonation} step={1} value={typed} onChange={(event) => setTyped(event.target.value)} />
      </div>
      <Action about="donate" obstacle={obstacle} busy={sending} onPress={() => void give()}>{t("donate.submit")}</Action>
      <p className="hint">{t("money.yours", { coins })}</p>
    </div>
  );
}

function Upgrades({ club, inside, act, sending }: MoneyProps) {
  const { t } = useLocale();
  const spends = club.game === null && club.you !== null && may(club.you.role, "spend");
  const percent = (level: number) => Math.round(clubBonus(level) * 100);
  return (
    <ul className="choices">
      {UPGRADES.map((upgrade) => {
        const level = inside.levels[upgrade];
        const price = inside.prices[upgrade];
        return (
          <li className="choice" key={upgrade}>
            <h3 id={`upgrade-${upgrade}`}>{t(`upgrade.${upgrade}`)}</h3>
            <p className="hint">{t(`upgrade.${upgrade}.line`)}</p>
            <p className="facts">
              <span>{t("upgrade.level", { level, last: upgrades.maxLevel })}</span>
              <span>{price === null ? t("upgrade.now", { percent: percent(level) }) : t("upgrade.effect", { before: percent(level), after: percent(level + 1) })}</span>
              {price !== null && <span>{t("fact.price", { coins: price })}</span>}
            </p>
            {spends && price !== null && (
              <Action
                about={`upgrade-${upgrade}`}
                obstacle={price > inside.coins ? t("upgrade.missing", { coins: price - inside.coins }) : null}
                busy={sending}
                onPress={() => void act("POST", "/api/club/upgrade", { upgrade })}
              >
                {t("upgrade.buy")}
              </Action>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** What the club owns, what it buys, and who paid. */
export function Money({ club, inside, act, sending }: MoneyProps) {
  const { t } = useLocale();
  return (
    <section aria-labelledby="money">
      <h2 id="money">{t("money.title")}</h2>
      <p className="balance">{t("money.balance", { coins: inside.coins })}</p>
      {club.game !== null && <p className="hint">{t("money.gameRun")}</p>}
      <Donate act={act} sending={sending} />
      <Upgrades club={club} inside={inside} act={act} sending={sending} />
      {inside.movements.length > 0 && (
        <details>
          <summary>{t("money.movements")}</summary>
          <ul className="movements">
            {inside.movements.map(({ nickname, amount, reason }, index) => {
              const values = { name: nickname ?? t(club.game === null ? "money.nobody" : "role.president"), coins: Math.abs(amount) };
              return <li key={index}>{reason === "donation" ? t("money.donation", values) : t("money.spent", { ...values, upgrade: t(`upgrade.${reason}`) })}</li>;
            })}
          </ul>
        </details>
      )}
    </section>
  );
}
