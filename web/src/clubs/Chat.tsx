import { useCallback, useEffect, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import type { Chat as ChatState, NewReport } from "../../../server/src/api.ts";
import { SETTINGS } from "../../../server/src/game/settings.ts";
import { useLocale } from "../i18n/useLocale.tsx";
import { useProgress } from "../progress/useProgress.tsx";
import { PlayerLink } from "../rankings/PlayerLink.tsx";
import { ApiError, call } from "../session/api.ts";
import { useSend } from "../useSend.ts";
import { useWhen } from "../useWhen.ts";

const EVERY_MS = 5000;
/** How far from the last message still counts as reading it, in pixels. */
const NEAR = 40;

/** What the members write to each other, asked for again while it is in sight. `page`: the one of the club that is open, which may hide it. `onGone`: the reader is no longer one of them. */
export function Chat({ club, page, onGone }: { club: number; page: string; onGone(): void }) {
  const { t, locale } = useLocale();
  const { send, sending, failure } = useSend();
  const [chat, setChat] = useState<ChatState | "loading" | "unreachable">("loading");
  const [text, setText] = useState("");
  /** The message about which a question is asked, then, once reported, thanks are given. */
  const [asking, setAsking] = useState<{ id: number; what: "remove" | "report" | "thanks" } | null>(null);
  const path = `/api/clubs/${club}/messages`;
  /** The request whose answer is the latest: one that left before is out of date. */
  const latest = useRef(0);
  const list = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const following = useRef(true);

  const gone = useRef(onGone);
  useEffect(() => {
    gone.current = onGone;
  });

  const load = useCallback(async () => {
    const request = ++latest.current;
    try {
      const next = await call<ChatState>("GET", path);
      if (request === latest.current) setChat(next);
    } catch (error) {
      if (request !== latest.current) return;
      if (error instanceof ApiError && error.code === "not_found") gone.current();
      else setChat((before) => (typeof before === "object" ? before : "unreachable"));
    }
  }, [path]);

  useEffect(() => {
    // On a phone, another page of the club may hide it: nobody reads it then.
    const look = () => {
      if (document.visibilityState === "visible" && (list.current?.checkVisibility?.() ?? true)) void load();
    };
    look();
    const timer = setInterval(look, EVERY_MS);
    return () => {
      clearInterval(timer);
      latest.current++;
    };
  }, [load, page]);

  // New messages come into sight, unless older ones are being read or a question is asked about one. The question itself does too.
  useLayoutEffect(() => {
    if (!list.current) return;
    if (asking) list.current.querySelector(".actions, .thanks")?.scrollIntoView?.({ block: "nearest" });
    else if (following.current) list.current.scrollTop = list.current.scrollHeight;
  }, [chat, asking, page]);

  // Opening it reads it: the buttons that called for it can rest.
  const { known, refresh } = useProgress();
  const calling = typeof known === "object" && known.progress.news.chat;
  useEffect(() => {
    if (calling && typeof chat === "object") void refresh();
  }, [calling, chat, refresh]);

  const change = (method: "POST" | "DELETE", address: string, body?: object) => send(async () => {
    const next = await call<ChatState>(method, address, body);
    latest.current++;
    setChat(next);
  });

  const write = async (event: FormEvent) => {
    event.preventDefault();
    if (text.trim() === "") return;
    following.current = true;
    if (await change("POST", path, { text })) setText("");
    field.current?.focus();
  };
  const remove = async (id: number) => {
    await change("DELETE", `${path}/${id}`);
    setAsking(null);
  };
  const report = async (id: number) => {
    const sent = await send(() => call("POST", "/api/reports", { kind: "message", id, reason: "offensive" } satisfies NewReport));
    setAsking(sent ? { id, what: "thanks" } : null);
  };

  const time = useWhen();

  return (
    <section className="chat" aria-labelledby="chat">
      <h2 id="chat" className="unseen">{t("chat.title")}</h2>
      <div
        ref={list} className="messages" role="log" aria-label={t("chat.title")} tabIndex={0}
        onScroll={({ currentTarget: { scrollHeight, scrollTop, clientHeight } }) => {
          following.current = scrollHeight - scrollTop - clientHeight < NEAR;
        }}
      >
        {chat === "unreachable" && <p className="hint">{t("error.unreachable")}</p>}
        {typeof chat === "object" && chat.messages.length === 0 && <p className="hint">{t("chat.empty")}</p>}
        {typeof chat === "object" && chat.messages.map(({ id, at, nickname, text: said, yours, removable }) => (
          <article key={id} className={yours ? "yours" : undefined}>
            <header>
              <time dateTime={at}>{time(at)}</time>
              <PlayerLink nickname={nickname} />
              {asking?.id !== id && (
                <span className="about">
                  {!yours && <button type="button" aria-label={t("chat.report")} title={t("chat.report")} onClick={() => setAsking({ id, what: "report" })}>!</button>}
                  {removable && <button type="button" aria-label={t("chat.remove")} title={t("chat.remove")} onClick={() => setAsking({ id, what: "remove" })}>×</button>}
                </span>
              )}
            </header>
            <p>{said}</p>
            {asking?.id === id && asking.what === "thanks" && <p role="status" className="thanks">{t("report.thanks")}</p>}
            {asking?.id === id && asking.what !== "thanks" && (
              <div className="actions">
                <button type="button" className="button" aria-disabled={sending} onClick={() => void (asking.what === "remove" ? remove(id) : report(id))}>{t(`chat.${asking.what}.confirm`)}</button>
                <button type="button" className="button plain" onClick={() => setAsking(null)}>{t("confirmation.cancel")}</button>
              </div>
            )}
          </article>
        ))}
      </div>
      {failure && <p className="failure" role="alert">{t(failure)}</p>}
      <form onSubmit={(event) => void write(event)}>
        <div className="field">
          <label htmlFor="message" className="unseen">{t("chat.label")}</label>
          <input
            ref={field} id="message" type="text" autoComplete="off" enterKeyHint="send" placeholder={t("chat.label")}
            maxLength={SETTINGS.club.chat.length} value={text} onChange={(event) => setText(event.target.value)}
          />
        </div>
        <button type="submit" className="button" aria-disabled={sending}>{t("chat.send")}</button>
      </form>
    </section>
  );
}
