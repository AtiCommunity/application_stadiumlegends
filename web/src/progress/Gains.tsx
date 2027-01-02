/** What a finished job, training or visit to the physio gave, until the player collects it. */
import { useRef, type ReactNode } from "react";
import type { Reward } from "../../../server/src/api.ts";
import { ItemDrawing } from "../character/ItemDrawing.tsx";
import { useLocale } from "../i18n/useLocale.tsx";
import { BoltIcon, CoinIcon, MegaphoneIcon, StarIcon, TrainingIcon } from "../icons.tsx";
import { Link } from "../navigation.tsx";
import { useSend } from "../useSend.ts";
import { fly, type Target } from "./fly.ts";
import { itemName } from "./names.ts";
import { jobTitle } from "./Status.tsx";
import { useProgress } from "./useProgress.tsx";

interface Row {
  to: Target;
  icon: ReactNode;
  amount?: number;
  label: string;
}

const COLOURS = ["#ffcf33", "#e8503a", "#4fc3f7", "#7ed957", "#ffffff"];

/** They fall once. Without motion, they hang in the air. */
const Confetti = () => (
  <svg className="confetti" viewBox="0 0 100 60" preserveAspectRatio="none" aria-hidden="true">
    {Array.from({ length: 30 }, (_, index) => (
      <rect key={index} x={(index * 37) % 98} y={(index * 23) % 52} width="1.4" height="2" fill={COLOURS[index % COLOURS.length]} />
    ))}
  </svg>
);

/** `combo`: of the training that ended. */
export function Gains({ gains, combo = 0 }: { gains: Reward; combo?: number }) {
  const { t, locale } = useLocale();
  const { collect } = useProgress();
  const { send, sending } = useSend();
  const list = useRef<HTMLUListElement>(null);
  const number = new Intl.NumberFormat(locale, { signDisplay: "always" });
  const rows: Row[] = [];
  if (gains.kind === "physio") rows.push({ to: "energy", icon: <BoltIcon />, amount: gains.energy, label: t("gains.energy") });
  if (gains.kind === "training") rows.push({ to: "player", icon: <TrainingIcon />, amount: gains.points, label: t(`skill.${gains.skill}`) });
  if (gains.kind !== "physio" && gains.coins > 0) rows.push({ to: "coins", icon: <CoinIcon />, amount: gains.coins, label: t("status.coins") });
  if (gains.kind === "job") {
    rows.push({ to: "player", icon: <MegaphoneIcon />, amount: gains.popularity, label: t("sheet.fame") });
    if (gains.item !== null) rows.push({ to: "player", icon: <ItemDrawing item={gains.item} />, label: t("gains.item", { item: itemName(t, gains.item) }) });
  }
  if (gains.kind === "training" && gains.stars > 0) rows.push({ to: "stars", icon: <StarIcon />, amount: gains.stars, label: t("status.stars") });
  return (
    <>
      <Confetti />
      <section className={sending ? "spoils leaving" : "spoils"} aria-labelledby="gains">
        <h2 id="gains">{t(`gains.${gains.kind}`)}</h2>
        {gains.kind === "job" && <p>{t(jobTitle(gains.job))}</p>}
        {gains.kind === "training" && combo > 1 && <p>{t("gains.combo", { count: combo })}</p>}
        <ul ref={list}>
          {rows.map(({ to, icon, amount, label }) => (
            <li key={label} data-to={to}>
              <span className="icons" aria-hidden="true">{icon}</span>
              {amount !== undefined && <strong>{number.format(amount)}</strong>} <span>{label}</span>
            </li>
          ))}
        </ul>
        <button type="button" className="button big" aria-disabled={sending}
          onClick={() => void send(() => collect(gains.kind === "physio" ? "physio" : "activity", () => fly(list.current)))}>
          {t("gains.collect")}
        </button>
      </section>
    </>
  );
}

/** In the place of a button that starts something, when gains wait on another screen. */
export function Uncollected({ at }: { at: string }) {
  const { t } = useLocale();
  return (
    <>
      <p className="obstacle">{t("error.uncollected")}</p>
      <Link className="button" href={at}>{t("gains.go")}</Link>
    </>
  );
}
