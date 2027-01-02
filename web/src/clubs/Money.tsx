import { useState } from "react";
import type { Club } from "../../../server/src/api.ts";
import { clubBonus, may, type Upgrade } from "../../../server/src/game/club.ts";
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
export function Donate({ inside, act, sending }: MoneyProps) {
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
      <p className="balance">{t("money.balance", { coins: inside.coins })}</p>
      <div className="field">
        <label htmlFor="donation" id="donate">{t("donate.label")}</label>
        <input id="donation" type="number" inputMode="numeric" min={minDonation} step={1} value={typed} onChange={(event) => setTyped(event.target.value)} />
      </div>
      <Action about="donate" obstacle={obstacle} busy={sending} onPress={() => void give()}>{t("donate.submit")}</Action>
      <p className="hint">{t("money.yours", { coins })}</p>
    </div>
  );
}

/** What one part of the club brings, and the next level for those who may spend. */
export function UpgradeSheet({ club, inside, act, sending, upgrade }: MoneyProps & { upgrade: Upgrade }) {
  const { t, locale } = useLocale();
  const spends = club.game === null && club.you !== null && may(club.you.role, "spend");
  const percent = (level: number) => new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(clubBonus(upgrade, level) * 100);
  const level = inside.levels[upgrade];
  const price = inside.prices[upgrade];
  return (
    <div className="upgrade">
      <p id="upgrade">{t(`upgrade.${upgrade}.line`)}</p>
      <p className="facts">
        <span>{t("upgrade.level", { level, last: upgrades.maxLevel })}</span>
        <span>{price === null ? t("upgrade.now", { percent: percent(level) }) : t("upgrade.effect", { before: percent(level), after: percent(level + 1) })}</span>
        {price !== null && <span>{t("fact.price", { coins: price })}</span>}
      </p>
      <p className="hint">{t(club.game === null ? "money.balance" : "money.gameRun", { coins: inside.coins })}</p>
      {spends && price !== null && (
        <Action
          about="upgrade"
          obstacle={price > inside.coins ? t("upgrade.missing", { coins: price - inside.coins }) : null}
          busy={sending}
          onPress={() => void act("POST", "/api/club/upgrade", { upgrade })}
        >
          {t("upgrade.buy")}
        </Action>
      )}
    </div>
  );
}
