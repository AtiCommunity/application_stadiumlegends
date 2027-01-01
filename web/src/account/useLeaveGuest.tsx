import { useState, type ReactNode } from "react";
import { useLocale } from "../i18n/useLocale.tsx";
import { usePlayer } from "../session/usePlayer.tsx";
import { Confirmation } from "./Confirmation.tsx";

/** Opening another account loses the guest who plays on this browser: the player has to agree first. */
export function useLeaveGuest<Fields>(proceed: (fields: Fields) => void) {
  const { t } = useLocale();
  const { me } = usePlayer();
  const [waiting, setWaiting] = useState<Fields | null>(null);
  const guest = typeof me === "object" && me.account === "guest" ? me.player : null;

  const warning: ReactNode = guest && waiting && (
    <Confirmation
      title={t("leave.title")}
      confirm={t("leave.confirm")}
      sending={false}
      onConfirm={() => {
        setWaiting(null);
        proceed(waiting);
      }}
      onCancel={() => setWaiting(null)}
    >
      <p>{t("leave.text", { nickname: guest.nickname })}</p>
    </Confirmation>
  );

  return {
    warning,
    ask: (fields: Fields) => (guest ? setWaiting(fields) : proceed(fields)),
    /** The fields changed: what was waiting is out of date. */
    forget: () => setWaiting(null),
  };
}
