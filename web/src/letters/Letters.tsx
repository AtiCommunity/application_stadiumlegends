/** What players write to each other: the letter box, as in the original game, and the letter being written. */
import { useEffect, useState, type SyntheticEvent } from "react";
import type { Letters, NewReport } from "../../../server/src/api.ts";
import { SETTINGS } from "../../../server/src/game/settings.ts";
import { useLocale } from "../i18n/useLocale.tsx";
import { LetterIcon } from "../icons.tsx";
import { Link } from "../navigation.tsx";
import { Popup } from "../Popup.tsx";
import { useProgress } from "../progress/useProgress.tsx";
import { PlayerLink } from "../rankings/PlayerLink.tsx";
import { call } from "../session/api.ts";
import { usePlayer } from "../session/usePlayer.tsx";
import { useSend } from "../useSend.ts";
import { useWhen } from "../useWhen.ts";

type Letter = Letters["letters"][number];
interface Draft {
  to: string;
  subject: string;
}

/** Cut to what a subject may hold. */
const answerTo = (subject: string) => [...(subject.startsWith("Re: ") ? subject : `Re: ${subject}`)].slice(0, SETTINGS.letters.subjectLength).join("");

function Writing({ draft, onSent }: { draft: Draft; onSent(): void }) {
  const { t } = useLocale();
  const { me } = usePlayer();
  const { send, sending, failure } = useSend();
  const [letter, setLetter] = useState({ ...draft, text: "" });
  if (typeof me === "object" && me.account === "guest") {
    return (
      <div className="letter">
        <p>{t("error.guest_letter")}</p>
        <Link className="button" href="/sign-up">{t("invite.accept")}</Link>
      </div>
    );
  }
  const post = async (event: SyntheticEvent) => {
    event.preventDefault();
    if (await send(() => call("POST", "/api/letters", letter))) onSent();
  };
  const field = (name: "to" | "subject", longest: number) => (
    <div className="field">
      <label htmlFor={`letter-${name}`}>{t(`letters.${name}`)}</label>
      <input
        id={`letter-${name}`} type="text" required autoComplete="off" maxLength={longest}
        value={letter[name]} onChange={({ target: { value } }) => setLetter((before) => ({ ...before, [name]: value }))}
      />
    </div>
  );
  return (
    <form className="letter saying" onSubmit={(event) => void post(event)}>
      {field("to", 20)}
      {field("subject", SETTINGS.letters.subjectLength)}
      <textarea
        aria-label={t("letters.text")} placeholder={t("letters.text")} required rows={5} maxLength={SETTINGS.letters.length}
        value={letter.text} onChange={({ target: { value } }) => setLetter((before) => ({ ...before, text: value }))}
      />
      {failure && <p className="failure" role="alert">{t(failure)}</p>}
      <button type="submit" className="button" aria-disabled={sending}>{t("letters.send")}</button>
    </form>
  );
}

/** On the page of another player. */
export function WriteTo({ nickname }: { nickname: string }) {
  const { t } = useLocale();
  const [step, setStep] = useState<"closed" | "writing" | "sent">("closed");
  return (
    <>
      <button type="button" className="write-to" aria-label={t("letters.writeTo", { nickname })} title={t("letters.writeTo", { nickname })} onClick={() => setStep("writing")}><LetterIcon /></button>
      {step !== "closed" && (
        <Popup small title={t("letters.new")} onClose={() => setStep("closed")}>
          {step === "sent" ? <p role="status">{t("letters.sent")}</p> : <Writing draft={{ to: nickname, subject: "" }} onSent={() => setStep("sent")} />}
        </Popup>
      )}
    </>
  );
}

interface ReadingProps {
  letter: Letter;
  blocked: boolean;
  sending: boolean;
  onAnswer(): void;
  onChange(method: "POST" | "DELETE", address: string): void;
  onReport(): Promise<boolean>;
}

function Reading({ letter: { id, at, from, subject, text }, blocked, sending, onAnswer, onChange, onReport }: ReadingProps) {
  const { t } = useLocale();
  const when = useWhen();
  const [asking, setAsking] = useState<"report" | "block" | "thanks" | null>(null);
  const confirm = async () => {
    if (asking === "block") onChange("POST", `/api/letters/${id}/block`);
    setAsking(asking === "report" && await onReport() ? "thanks" : null);
  };
  return (
    <article className="letter">
      <h3>{subject}</h3>
      <p className="from"><PlayerLink nickname={from} /> <time dateTime={at}>{when(at)}</time></p>
      <p className="letter-text">{text}</p>
      {asking === "thanks" && <p role="status">{t("report.thanks")}</p>}
      {asking === "report" || asking === "block" ? (
        <div className="actions">
          <button type="button" className="button" aria-disabled={sending} onClick={() => void confirm()}>{t(asking === "block" ? "letters.block.confirm" : "chat.report.confirm", { nickname: from })}</button>
          <button type="button" className="button plain" onClick={() => setAsking(null)}>{t("confirmation.cancel")}</button>
        </div>
      ) : (
        <div className="actions">
          <button type="button" className="button" onClick={onAnswer}>{t("letters.answer")}</button>
          <button type="button" className="button plain" aria-disabled={sending} onClick={() => onChange("DELETE", `/api/letters/${id}`)}>{t("letters.remove")}</button>
          <button type="button" className="quiet" onClick={() => setAsking("report")}>{t("letters.report")}</button>
          {!blocked && <button type="button" className="quiet" onClick={() => setAsking("block")}>{t("letters.block")}</button>}
        </div>
      )}
    </article>
  );
}

function Box() {
  const { t } = useLocale();
  const when = useWhen();
  const { refresh } = useProgress();
  const { send, sending, failure } = useSend();
  const [box, setBox] = useState<Letters | "loading" | "unreachable">("loading");
  const [open, setOpen] = useState<number | Draft | "sent" | null>(null);

  useEffect(() => {
    let left = false;
    call<Letters>("GET", "/api/letters").then((found) => !left && setBox(found), () => !left && setBox("unreachable"));
    return () => {
      left = true;
    };
  }, []);

  if (box === "loading") return <p aria-busy="true" />;
  if (box === "unreachable") return <p role="alert">{t("error.unreachable")}</p>;
  const { letters, blocked } = box;
  const letter = typeof open === "number" ? letters.find(({ id }) => id === open) : undefined;
  const change = (method: "POST" | "DELETE", address: string) => send(async () => {
    setBox(await call<Letters>(method, address));
    void refresh();
  });
  const read = ({ id, read: before }: Letter) => {
    setOpen(id);
    if (!before) void change("POST", `/api/letters/${id}/read`);
  };
  const writing = typeof open === "object" && open !== null;
  return (
    <div className="letter-box" data-open={letter || writing || open === "sent" ? "" : undefined}>
      <section aria-label={t("letters.title")}>
        <div className="letter-tools">
          <button type="button" className="button" onClick={() => setOpen({ to: "", subject: "" })}>{t("letters.write")}</button>
          <span>{t("letters.count", { count: letters.length, all: SETTINGS.letters.inbox })}</span>
        </div>
        {letters.length === 0 ? <p className="hint">{t("letters.empty")}</p> : (
          <ul>
            {letters.map((each) => (
              <li key={each.id}>
                <button type="button" className={each.read ? undefined : "unread"} aria-pressed={each.id === open} onClick={() => read(each)}>
                  <b>{each.from}</b> <time dateTime={each.at}>{when(each.at)}</time> <span>{!each.read && <span className="unseen">{t("letters.unread")} </span>}{each.subject}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {blocked.map((nickname) => (
          <p key={nickname} className="blocked">
            {t("letters.blocked", { nickname })} <button type="button" className="quiet" aria-disabled={sending} onClick={() => void change("DELETE", `/api/blocked/${encodeURIComponent(nickname)}`)}>{t("letters.unblock")}</button>
          </p>
        ))}
      </section>
      <div className="letter-page">
        <button type="button" className="quiet to-letters" onClick={() => setOpen(null)}>← {t("letters.all")}</button>
        {failure && <p className="failure" role="alert">{t(failure)}</p>}
        {open === "sent" && <p role="status">{t("letters.sent")}</p>}
        {writing && <Writing key={open.to} draft={open} onSent={() => setOpen("sent")} />}
        {letter && (
          <Reading
            key={letter.id} letter={letter} blocked={blocked.includes(letter.from)} sending={sending}
            onAnswer={() => setOpen({ to: letter.from, subject: answerTo(letter.subject) })} onChange={(method, address) => void change(method, address)}
            onReport={() => send(() => call("POST", "/api/reports", { kind: "letter", id: letter.id, reason: "offensive" } satisfies NewReport))}
          />
        )}
      </div>
    </div>
  );
}

/** Among the tools at the top, with how many letters wait. */
export function LetterBox() {
  const { t } = useLocale();
  const { known } = useProgress();
  const [open, setOpen] = useState(false);
  const unread = typeof known === "object" ? known.progress.news.letters : 0;
  const name = unread > 0 ? t("letters.waiting", { count: unread }) : t("letters.title");
  return (
    <>
      <button type="button" className="tool letters" aria-label={name} title={name} onClick={() => setOpen(true)}>
        <LetterIcon />
        {unread > 0 && <span className="count" aria-hidden="true">{unread}</span>}
      </button>
      {open && <Popup title={t("letters.title")} layout="post" onClose={() => setOpen(false)}><Box /></Popup>}
    </>
  );
}
