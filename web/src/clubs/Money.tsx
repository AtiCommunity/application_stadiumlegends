import { useState } from "react";
import type { Club } from "../../../server/src/api.ts";
import { clubBonus, may, upgradeStars, type Currency, type Upgrade } from "../../../server/src/game/club.ts";
import { SETTINGS } from "../../../server/src/game/settings.ts";
import { useLocale } from "../i18n/useLocale.tsx";
import { Action } from "../progress/Action.tsx";
import { useProgress } from "../progress/useProgress.tsx";
import { Log } from "./Log.tsx";
import { Coach, Manager } from "./Staff.tsx";
import type { Acting } from "./useClub.tsx";

const { minDonation, upgrades } = SETTINGS.club;

interface MoneyProps extends Acting {
  club: Club;
  inside: NonNullable<Club["inside"]>;
}

/** Everyone may give. */
export function Donate({ club, inside, act, sending, currency }: MoneyProps & { currency: Currency }) {
  const { t } = useLocale();
  const { known, refresh } = useProgress();
  const [typed, setTyped] = useState(currency === "coins" ? "50" : "1");
  /** The last gift, until another amount is typed: what the same one would need again is of no interest. */
  const [given, setGiven] = useState<number | null>(null);
  if (typeof known === "string") return null;
  const yours = known.progress[currency];
  const minimum = currency === "coins" ? minDonation : 1;
  const gift = Number(typed);
  const obstacle = !Number.isInteger(gift) || gift < minimum
    ? currency === "coins" ? t("donate.minimum", { coins: minimum }) : t("donate.minimum.stars")
    : gift > yours ? t(currency === "coins" ? "obstacle.coins" : gift - yours === 1 ? "legendary.short.one" : "legendary.short", { [currency]: gift - yours }) : null;
  const give = async () => {
    const taken = await act("POST", "/api/club/donate", { [currency]: gift });
    await refresh();
    setGiven(taken ? gift : null);
  };
  return (
    <div className="donate">
      <p className="balance">{currency === "coins" ? t("money.balance", { coins: inside.coins }) : t("money.balance.stars", { stars: inside.stars })}</p>
      <div className="field">
        <label htmlFor="donation" id="donate">{t("donate.label")}</label>
        <input id="donation" type="number" inputMode="numeric" min={minimum} step={1} value={typed} onChange={(event) => {
          setTyped(event.target.value);
          setGiven(null);
        }} />
      </div>
      <p className="thanks" role="status">{given !== null && t(currency === "coins" ? "donate.thanks" : "donate.thanks.stars", { [currency]: given })}</p>
      <Action about="donate" obstacle={given === null ? obstacle : null} busy={sending || obstacle !== null} onPress={() => void give()}>{t("donate.submit")}</Action>
      <p className="hint">{currency === "coins" ? t("money.yours", { coins: yours }) : t("money.yours.stars", { stars: yours })}</p>
      <Log club={club} movements={inside.movements} />
    </div>
  );
}

/** What one part of the club brings, and the next level for those who may spend. */
/** Who the window is about, where it hides the ground: the stylesheet only shows this on a phone or an upright tablet. */
export function UpgradeScene({ level, upgrade }: { level: number; upgrade: Exclude<Upgrade, "stadium"> }) {
  const Person = upgrade === "coach" ? Coach : Manager;
  return <div className="upgrade-scene" aria-hidden="true"><Person level={level} label="" /></div>;
}

export function UpgradeSheet({ club, inside, act, sending, upgrade }: Omit<MoneyProps, "inside"> & { inside: Club["inside"]; upgrade: Upgrade }) {
  const { t, locale } = useLocale();
  const spends = club.game === null && club.you !== null && may(club.you.role, "spend");
  const percent = (level: number) => new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(clubBonus(upgrade, level) * 100);
  const level = club.levels[upgrade];
  // A visitor only looks.
  if (!inside) {
    return (
      <div className="upgrade">
        <p id="upgrade">{t(`upgrade.${upgrade}.line`)}</p>
        <p className="facts"><span>{t("upgrade.level", { level, last: upgrades.maxLevel })}</span><span>{t("upgrade.now", { percent: percent(level) })}</span></p>
      </div>
    );
  }
  const price = inside.prices[upgrade];
  const stars = upgradeStars(level);
  const missing = stars - inside.stars;
  return (
    <div className="upgrade">
      <p id="upgrade">{t(`upgrade.${upgrade}.line`)}</p>
      <p className="facts">
        <span>{t("upgrade.level", { level, last: upgrades.maxLevel })}</span>
        <span>{price === null ? t("upgrade.now", { percent: percent(level) }) : t("upgrade.effect", { before: percent(level), after: percent(level + 1) })}</span>
        {price !== null && <span>{t("fact.price", { coins: price })}</span>}
        {stars > 0 && <span>{t("upgrade.stars", { stars })}</span>}
      </p>
      <p className="hint">{t(club.game === null ? "money.balance" : "money.gameRun", { coins: inside.coins })}{stars > 0 && ` ${t("money.balance.stars", { stars: inside.stars })}`}</p>
      {spends && price !== null && (
        <Action
          about="upgrade"
          obstacle={price > inside.coins ? t("upgrade.missing", { coins: price - inside.coins }) : missing > 0 ? t("upgrade.missing.stars", { stars: missing }) : null}
          busy={sending}
          onPress={() => void act("POST", "/api/club/upgrade", { upgrade })}
        >
          {t("upgrade.buy")}
        </Action>
      )}
    </div>
  );
}
