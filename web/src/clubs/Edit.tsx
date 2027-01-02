import { useState, type SyntheticEvent } from "react";
import type { Club } from "../../../server/src/api.ts";
import { useLocale } from "../i18n/useLocale.tsx";
import { CrestMaker } from "./CrestMaker.tsx";
import { OpenChoice } from "./OpenChoice.tsx";
import type { Acting } from "./useClub.tsx";

/** The crest and the door of a club, for its president. Its name never changes. */
export function Edit({ club, crest: before, act, sending, onDone }: Acting & { club: Club; crest: NonNullable<Club["crest"]>; onDone(): void }) {
  const { t } = useLocale();
  const [crest, setCrest] = useState(before);
  const [open, setOpen] = useState(club.open);
  const submit = async (event: SyntheticEvent) => {
    event.preventDefault();
    if (await act("PATCH", "/api/club", { crest, open })) onDone();
  };
  return (
    <form className="panel" onSubmit={submit}>
      <CrestMaker design={crest} onChange={setCrest} />
      <OpenChoice open={open} onChange={setOpen} />
      <button type="submit" className="button" aria-disabled={sending}>{t("edit.save")}</button>
    </form>
  );
}
