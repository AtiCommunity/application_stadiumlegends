import { useState } from "react";
import type { Club } from "../../../server/src/api.ts";
import { Confirmation } from "../account/Confirmation.tsx";
import { useLocale } from "../i18n/useLocale.tsx";
import type { Acting } from "./useClub.tsx";

/** What the president may do about a member. Handing over the club and excluding ask for confirmation. */
export function Manage({ person, tailor, act, sending }: Acting & { person: Club["people"][number]; /** They may change the shirt. */ tailor: boolean }) {
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const [asking, setAsking] = useState<"president" | "exclude" | null>(null);
  const member = `/api/club/members/${person.id}`;
  const appoint = (role: "president" | "captain" | "member") => act("POST", `${member}/role`, { role });
  const confirm = async () => {
    await (asking === "president" ? appoint("president") : act("DELETE", member));
    setAsking(null);
  };
  const other = person.role === "captain" ? "member" : "captain";

  return (
    <div className="manage">
      <button type="button" className="button plain" aria-expanded={open} onClick={() => setOpen(!open)}>{t(open ? "manage.close" : "manage.open")}</button>
      {open && !asking && (
        <>
          <button type="button" className="button plain" aria-disabled={sending} onClick={() => void appoint(other)}>{t(`manage.${other}`)}</button>
          <button type="button" className="button plain" aria-disabled={sending} onClick={() => void act("POST", `${member}/shirt`, { allowed: !tailor })}>{t(tailor ? "manage.shirt.back" : "manage.shirt")}</button>
          <button type="button" className="button plain" onClick={() => setAsking("president")}>{t("manage.president")}</button>
          <button type="button" className="button plain" onClick={() => setAsking("exclude")}>{t("manage.exclude")}</button>
        </>
      )}
      {open && asking && (
        <Confirmation
          title={t(`manage.${asking}`)}
          confirm={t(`manage.${asking}.confirm`)}
          sending={sending}
          onConfirm={() => void confirm()}
          onCancel={() => setAsking(null)}
        >
          <p>{t(`manage.${asking}.text`, { nickname: person.nickname })}</p>
        </Confirmation>
      )}
    </div>
  );
}
