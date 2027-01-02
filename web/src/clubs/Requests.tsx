import type { Club } from "../../../server/src/api.ts";
import { PositionName } from "../character/PositionChoice.tsx";
import { useLocale } from "../i18n/useLocale.tsx";
import type { Acting } from "./useClub.tsx";

/** Those who ask to join, for the president and the captains. */
export function Requests({ requests, act, sending }: Acting & { requests: NonNullable<NonNullable<Club["inside"]>["requests"]> }) {
  const { t } = useLocale();
  return (
    <section aria-labelledby="requests">
      <h2 id="requests">{t("requests.title")}</h2>
      <ul className="members">
        {requests.map(({ id, nickname, position, talent }) => {
          const answer = (accept: boolean) => void act("POST", `/api/club/requests/${id}`, { accept });
          return (
            <li key={id}>
              <span className="name">
                <strong id={`asker-${id}`}>{nickname}</strong>
                <small><PositionName position={position} /></small>
              </span>
              <span className="talent">{t("club.talent", { talent })}</span>
              <div className="actions">
                <button type="button" className="button" aria-describedby={`asker-${id}`} aria-disabled={sending} onClick={() => answer(true)}>{t("requests.accept")}</button>
                <button type="button" className="button plain" aria-describedby={`asker-${id}`} aria-disabled={sending} onClick={() => answer(false)}>{t("requests.refuse")}</button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
