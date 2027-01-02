import { useState } from "react";
import type { Player } from "../../../server/src/api.ts";
import { physioRefusal } from "../../../server/src/game/physio.ts";
import { SETTINGS } from "../../../server/src/game/settings.ts";
import { WashedContext } from "../character/body.tsx";
import { Infirmary, Massage } from "../character/Physio.tsx";
import { useLocale } from "../i18n/useLocale.tsx";
import { Action } from "../progress/Action.tsx";
import { gainsAt } from "../progress/gains.ts";
import { Gains, Uncollected } from "../progress/Gains.tsx";
import { News, OutOfReach } from "../progress/Status.tsx";
import { useProgress } from "../progress/useProgress.tsx";
import { Refusal } from "../Refusal.tsx";
import { tierOf, WASHED_FROM } from "../tiers.ts";
import { useTitle } from "../useTitle.ts";

/** Energy for a star. It takes no time, so it is possible whatever the player is doing. */
export function Physio({ player }: { player: Player }) {
  const { t } = useLocale();
  const { known, failure, seePhysio } = useProgress();
  const { energy, stars, perDay } = SETTINGS.physio;
  useTitle(t("physio.title"));
  const progress = typeof known === "object" ? known.progress : null;
  const tier = tierOf(progress?.popularity.level ?? 1);
  const visits = progress?.physioVisits ?? null;
  // The visits made before this screen opened. They start again from zero every day.
  const [before, setBefore] = useState(visits);
  if (visits !== null && (before === null || visits < before)) setBefore(visits);
  const refusal = progress && physioRefusal({ ...progress, visits: progress.physioVisits });
  const waiting = progress?.physioWaiting ?? 0;
  const uncollected = progress && gainsAt(progress)[0];
  return (
    <main className="place">
      <h1>{t("physio.title")}</h1>
      {known === "unreachable" && <OutOfReach />}
      <News />
      <Refusal failure={failure} />
      <div className="stage" aria-busy={known === "loading"}>
        <Infirmary tier={tier} />
        <div className="cast"><WashedContext value={tier >= WASHED_FROM}><Massage tier={tier} player={player} treatments={visits === null || before === null ? 0 : Math.max(0, visits - before)} /></WashedContext></div>
        {waiting > 0 && <Gains gains={{ kind: "physio", energy: waiting }} />}
        {progress && waiting === 0 && (
          <section className="sheet" aria-labelledby="massage">
            <h2 id="massage">{t("physio.name")}</h2>
            <p>{t(`physio.line.${tier}`)}</p>
            <dl>
              <div className="fact"><dt>{t("physio.gives")}</dt><dd>{t("physio.energy", { energy })}</dd></div>
              <div className="fact"><dt>{t("sheet.price")}</dt><dd>{t("physio.price", { stars })}</dd></div>
              <div className="fact"><dt>{t("physio.left")}</dt><dd>{t("physio.visits", { left: perDay - progress.physioVisits, all: perDay })}</dd></div>
            </dl>
            {uncollected ? <Uncollected at={uncollected} /> : <Action about="massage" obstacle={refusal && t(`error.${refusal}`)} onPress={() => void seePhysio()}>{t("physio.action")}</Action>}
          </section>
        )}
      </div>
    </main>
  );
}
