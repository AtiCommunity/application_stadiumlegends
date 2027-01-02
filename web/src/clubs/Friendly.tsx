/** Another club, met at once for a star. */
import type { AskedMatch, Club } from "../../../server/src/api.ts";
import { SETTINGS } from "../../../server/src/game/settings.ts";
import { useLocale } from "../i18n/useLocale.tsx";
import { navigate } from "../navigation.tsx";
import { useProgress } from "../progress/useProgress.tsx";
import { Refusal } from "../Refusal.tsx";
import { call } from "../session/api.ts";
import { useSend } from "../useSend.ts";

const { friendlyStars } = SETTINGS.match;

export function Friendly({ club }: { club: Club }) {
  const { t } = useLocale();
  const { known, refresh } = useProgress();
  const { send, sending, failure } = useSend();
  const poor = typeof known !== "object" || known.progress.stars < friendlyStars;
  const ask = () => send(async () => {
    const { match } = await call<AskedMatch>("POST", `/api/clubs/${club.id}/friendly`);
    void refresh();
    navigate(`/match/${match}`);
  });
  return (
    <>
      <Refusal failure={failure} />
      <button type="button" className="button" aria-label={t("friendly.price")} title={t("friendly.hint")} aria-disabled={sending || poor} onClick={() => !poor && void ask()}>
        {t("friendly.ask")} <b>{friendlyStars} ★</b>
      </button>
    </>
  );
}
