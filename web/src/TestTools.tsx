import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import type { TestGain, TestShortcut } from "../../server/src/api.ts";
import { Folders } from "./Folders.tsx";
import { useLocale } from "./i18n/useLocale.tsx";
import {
  AgainIcon, BoltIcon, CoinIcon, CupIcon, EmptyIcon, FlaskIcon, GiftIcon, JobsIcon, LetterIcon, MegaphoneIcon, PitchIcon, RoundIcon, ShopIcon, StarIcon, StadiumIcon, SunIcon,
  TrainingIcon,
} from "./icons.tsx";
import { navigate } from "./navigation.tsx";
import { call } from "./session/api.ts";
import { useSend } from "./useSend.ts";

/** In levels for the popularity. */
const GAINS: [TestGain, ReactNode, number[]][] = [
  ["coins", <CoinIcon />, [1_000, 100_000, 10_000_000]],
  ["stars", <StarIcon />, [10, 100, 1_000]],
  ["skills", <TrainingIcon />, [50, 500, 5_000]],
  ["form", <><TrainingIcon /><MegaphoneIcon /></>, [50, 500, 5_000]],
  ["popularity", <MegaphoneIcon />, [1, 10, 100]],
];
const ACTIONS: Record<"player" | "club", [TestShortcut, ReactNode][]> = {
  player: [
    ["finish", <JobsIcon />], ["day", <SunIcon />], ["energy", <BoltIcon />], ["tired", <EmptyIcon />],
    ["gift", <GiftIcon />], ["shops", <ShopIcon />], ["legendary", <CupIcon />],
  ],
  club: [["match", <PitchIcon />], ["round", <RoundIcon />], ["season", <CupIcon />], ["club", <StadiumIcon />]],
};
/** They ask first. */
const WIPES = ["reset", "world"] as const;
const PAGES = ["gains", "player", "club", "more"] as const;

/** How far the window was moved, never out of sight. */
function useMoved() {
  const [moved, setMoved] = useState({ x: 0, y: 0 });
  useEffect(() => {
    const back = () => setMoved({ x: 0, y: 0 });
    window.addEventListener("resize", back);
    return () => window.removeEventListener("resize", back);
  }, []);
  const onPointerDown = (event: PointerEvent<HTMLElement>) => {
    if (event.button !== 0 || (event.target as Element).closest("button")) return;
    const handle = event.currentTarget;
    const box = handle.parentElement!.getBoundingClientRect();
    const within = (distance: number, start: number, size: number, room: number) => Math.max(-start, Math.min(distance, room - start - size));
    const move = ({ clientX, clientY }: globalThis.PointerEvent) => setMoved({
      x: moved.x + within(clientX - event.clientX, box.left, box.width, innerWidth),
      y: moved.y + within(clientY - event.clientY, box.top, box.height, innerHeight),
    });
    const stop = () => {
      handle.removeEventListener("pointermove", move);
      handle.removeEventListener("pointerup", stop);
      handle.removeEventListener("pointercancel", stop);
    };
    handle.setPointerCapture(event.pointerId);
    handle.addEventListener("pointermove", move);
    handle.addEventListener("pointerup", stop);
    handle.addEventListener("pointercancel", stop);
  };
  return { style: { translate: `${moved.x}px ${moved.y}px` }, onPointerDown };
}

/** Shortcuts of the private test instance, in a window that leaves the game in sight. The real game never shows them. */
export function TestTools({ onDone }: { /** Absent without a player: only the e-mails are left. */ onDone?(): void }) {
  const { t, locale } = useLocale();
  const { send, sending, failure } = useSend();
  const [page, setPage] = useState<(typeof PAGES)[number]>("gains");
  const [done, setDone] = useState<string | null>(null);
  const [sure, setSure] = useState<(typeof WIPES)[number] | null>(null);
  const { style, onPointerDown } = useMoved();
  const panel = useRef<HTMLDetailsElement>(null);
  const close = () => {
    panel.current!.open = false;
    panel.current!.querySelector("summary")!.focus();
  };
  const use = async (label: string, path: string, body: object) => {
    setDone(null);
    setSure(null);
    if (!await send(() => call("POST", path, body))) return;
    setDone(label);
    onDone?.();
  };
  const openMail = () => send(async () => {
    setDone(null);
    const { link } = await call<{ link: string }>("GET", "/api/test/mail");
    panel.current!.open = false;
    navigate(link);
  });
  const shown = (amount: number) =>
    new Intl.NumberFormat(locale, { signDisplay: "always", notation: amount < 100_000 ? "standard" : "compact" }).format(amount);
  const act = (action: TestShortcut) => use(t(`test.${action}`), "/api/test", { action });
  /** The one that has just been done carries a tick. */
  const look = (label: string) => (done === label ? "button plain done" : "button plain");
  const mail = (
    <button type="button" className="button plain" aria-disabled={sending} onClick={() => void openMail()}><LetterIcon />{t("test.mail")}</button>
  );

  return (
    <details ref={panel} className="test-tools">
      <summary title={t("test.title")}><FlaskIcon /><span className="unseen">{t("test.title")}</span></summary>
      <div className="test-window" role="group" aria-label={t("test.title")} style={style} onKeyDown={({ key }) => key === "Escape" && close()}>
        <header onPointerDown={onPointerDown}>
          <FlaskIcon />
          <div>
            <strong>{t("test.title")}</strong>
            <p role="status">{done && t("test.done", { action: done })}</p>
            {failure && <p className="failure" role="alert">{t(failure)}</p>}
          </div>
          <button type="button" className="button plain" aria-label={t("popup.close")} onClick={close}>×</button>
        </header>
        {onDone ? (
          <>
            <Folders label={t("test.title")} current={page} folders={PAGES.map((name) => [name, t(`test.group.${name}`)] as const)} onOpen={(name) => {
              setPage(name);
              setSure(null);
            }} />
            <div className={`shortcuts ${page}`}>
              {page === "gains" && GAINS.map(([gain, icon, amounts]) => (
                <div key={gain} className="gain">
                  <span className="icons">{icon}</span>
                  <span>{t(`test.gain.${gain}`)}</span>
                  {amounts.map((amount) => {
                    const label = `${shown(amount)} ${t(`test.gain.${gain}`)}`;
                    return (
                      <button key={amount} type="button" className={look(label)} aria-label={label} aria-disabled={sending}
                        onClick={() => void use(label, "/api/test/gain", { gain, amount })}>
                        {shown(amount)}
                      </button>
                    );
                  })}
                </div>
              ))}
              {(page === "player" || page === "club") && ACTIONS[page].map(([action, icon]) => (
                <button key={action} type="button" className={look(t(`test.${action}`))} aria-disabled={sending} onClick={() => void act(action)}>
                  {icon}{t(`test.${action}`)}
                </button>
              ))}
              {page === "club" && <p>{t("test.round.what")}</p>}
              {page === "more" && (
                <>
                  {mail}
                  {WIPES.map((action) => (
                    <div key={action} className="wipe">
                      <p>{t(`test.${action}.what`)}</p>
                      {sure === action && <button type="button" className="button plain" onClick={() => setSure(null)}>{t("confirmation.cancel")}</button>}
                      <button type="button" className={`${look(t(`test.${action}`))} danger`} aria-disabled={sending}
                        onClick={() => (sure === action ? void act(action) : setSure(action))}>
                        <AgainIcon />{t(sure === action ? `test.${action}.sure` : `test.${action}`)}
                      </button>
                    </div>
                  ))}
                </>
              )}
            </div>
          </>
        ) : <div className="shortcuts">{mail}</div>}
      </div>
    </details>
  );
}
