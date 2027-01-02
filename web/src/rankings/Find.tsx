/** Finds a name in a ranking: a magnifier next to the pages, which opens a field in their place. */
import { useState, type ReactNode, type SyntheticEvent } from "react";
import type { ClubCard, ClubList } from "../../../server/src/api.ts";
import { useLocale } from "../i18n/useLocale.tsx";
import { LensIcon } from "../icons.tsx";
import { clubName } from "../matches/club.ts";
import { call } from "../session/api.ts";
import { useSend } from "../useSend.ts";

/** What is compared in a name: its letters and digits, without accents. */
export const plain = (text: string) => text.normalize("NFKD").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

/** The club whose name is the closest. Those run by the game have a name per language: the site looks for them itself. */
export async function findClub(t: ReturnType<typeof useLocale>["t"], text: string): Promise<ClubCard | null> {
  const key = plain(text);
  if (key === "") return null;
  const { clubs, gameRun } = await call<ClubList>("GET", `/api/clubs?search=${encodeURIComponent(text)}`);
  const far = (club: ClubCard) => {
    const name = plain(clubName(t, club));
    return name.length + (name.startsWith(key) ? 0 : 1000);
  };
  return [...clubs, ...gameRun.filter((club) => plain(clubName(t, club)).includes(key))].toSorted((a, b) => far(a) - far(b))[0] ?? null;
}

interface FindProps {
  label: string;
  /** The last search found nobody. */
  missing: boolean;
  /** True once it is in sight: the field closes. */
  onFind(text: string): Promise<boolean>;
  /** What stands there until something is searched. */
  children?: ReactNode;
}

export function Find({ label, missing, onFind, children }: FindProps) {
  const { t } = useLocale();
  const { send, sending, failure } = useSend();
  const [open, setOpen] = useState(missing);
  const [text, setText] = useState("");
  const submit = (event: SyntheticEvent) => {
    event.preventDefault();
    if (text.trim() !== "") void send(async () => setOpen(!await onFind(text)));
  };
  if (!open) {
    return (
      <div className="find">
        {children}
        <button type="button" className="lens" aria-label={label} title={label} onClick={() => setOpen(true)}><LensIcon /></button>
      </div>
    );
  }
  return (
    <form className="find" role="search" onSubmit={submit}>
      {(missing || failure) && <p role="alert">{t(failure ?? "rankings.nobody")}</p>}
      <input type="search" aria-label={label} placeholder={label} value={text} maxLength={100} autoFocus onChange={(event) => setText(event.target.value)} />
      <button type="submit" className="button" aria-disabled={sending}>{t("clubs.submit")}</button>
      <button type="button" className="lens" aria-label={t("popup.close")} title={t("popup.close")} onClick={() => setOpen(false)}>✕</button>
    </form>
  );
}
