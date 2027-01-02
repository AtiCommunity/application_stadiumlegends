import { useEffect, useState } from "react";
import type { Club as ClubState, Player } from "../../../server/src/api.ts";
import { Actions } from "../clubs/Actions.tsx";
import { placesOf } from "../clubs/ClubRow.tsx";
import { Chat } from "../clubs/Chat.tsx";
import { Edit } from "../clubs/Edit.tsx";
import { Friendly } from "../clubs/Friendly.tsx";
import { Ground, type Spot } from "../clubs/Ground.tsx";
import { Lineup } from "../clubs/Lineup.tsx";
import { Manage } from "../clubs/Manage.tsx";
import { Members } from "../clubs/Members.tsx";
import { Donate, UpgradeScene, UpgradeSheet } from "../clubs/Money.tsx";
import { Results } from "../clubs/Results.tsx";
import { Requests } from "../clubs/Requests.tsx";
import { mayDress, ShirtMaker } from "../clubs/ShirtMaker.tsx";
import { SignFirst } from "../clubs/SignFirst.tsx";
import { useClub, type Acting } from "../clubs/useClub.tsx";
import { may } from "../../../server/src/game/club.ts";
import type { MessageKey } from "../i18n/index.ts";
import { useLocale } from "../i18n/useLocale.tsx";
import { clubLine, clubName } from "../matches/club.ts";
import { Report } from "../moderation/Report.tsx";
import { Folders } from "../Folders.tsx";
import { Popup } from "../Popup.tsx";
import { Link, navigate } from "../navigation.tsx";
import { Countdown } from "../progress/Countdown.tsx";
import { useProgress } from "../progress/useProgress.tsx";
import { leagueName, leaguePath } from "../rankings/league.ts";
import { Refusal } from "../Refusal.tsx";
import { call } from "../session/api.ts";
import { usePlayer } from "../session/usePlayer.tsx";
import { useSend } from "../useSend.ts";
import { useTitle } from "../useTitle.ts";
import { NotFound } from "./NotFound.tsx";
import { Unreachable } from "./Unreachable.tsx";

interface PartProps extends Acting {
  club: ClubState;
}

/** For visitors: joining, asking, or why it is not possible. */
function Join({ club, act, sending, guest }: PartProps & { guest: boolean }) {
  const { t, locale } = useLocale();
  const { refresh } = useProgress();
  const join = async () => {
    // The next match is that of the new club.
    if (await act("POST", `/api/clubs/${club.id}/join`)) void refresh();
  };
  if (club.asked) {
    return (
      <>
        <p>{t("club.asked")}</p>
        <button type="button" className="button plain" aria-disabled={sending} onClick={() => void act("DELETE", `/api/clubs/${club.id}/request`)}>
          {t("club.withdraw")}
        </button>
      </>
    );
  }
  if (guest && club.game === null) return <SignFirst />;
  if (club.members >= placesOf(club)) return <p className="obstacle">{t("error.club_full")}</p>;
  if (club.waitUntil) {
    const time = new Intl.DateTimeFormat(locale, { weekday: "long", hour: "numeric", minute: "2-digit" }).format(new Date(club.waitUntil));
    return <p className="obstacle">{t("club.wait", { time })}</p>;
  }
  return (
    <button type="button" className="button big" aria-disabled={sending} onClick={() => void join()}>
      {t(club.open ? "club.join" : "club.ask")}
    </button>
  );
}

/** Asks once more, and says what it costs. Whoever leaves plays on without a club. */
function Leave({ club }: { club: ClubState }) {
  const { t } = useLocale();
  const { leave: forget } = usePlayer();
  const { refresh } = useProgress();
  const { send, sending, failure } = useSend();
  const leave = async () => {
    if (!await send(() => call("POST", "/api/club/leave"))) return;
    forget();
    void refresh();
    navigate("/club");
  };
  return (
    <div className="upgrade">
      <Refusal failure={failure} />
      <p>{t("club.leave.text", { club: clubName(t, club) })}</p>
      {!club.you?.hired && <p>{t("club.leave.wait")}</p>}
      {club.you?.role === "president" && <p>{t("club.leave.president")}</p>}
      <button type="button" className="button" aria-disabled={sending} onClick={() => void leave()}>{t("club.leave.confirm")}</button>
    </div>
  );
}

type Page = "ground" | "chat" | "results" | "members" | "lineup" | "shirt";
/** What opens above the screen. */
type Above = Exclude<Spot, "lineup" | "shirt"> | "leave";
const TITLES = { donation: "money.title", stars: "money.stars", edit: "edit.open", leave: "club.leave.title", coach: "upgrade.coach", manager: "upgrade.manager", stadium: "upgrade.stadium" } as const satisfies Record<Above, MessageKey>;

/** A club. `own`: the screen of the club of the reader, whichever it is. */
export function Club({ player, guest, id, own = false }: { player: Player; guest: boolean; id: number; own?: boolean }) {
  const { t } = useLocale();
  const { refresh } = usePlayer();
  const { known: progress } = useProgress();
  const unread = typeof progress === "object" && progress.progress.news.chat;
  const { club, load, act, sending, failure } = useClub(id);
  const [page, setPage] = useState<Page>("ground");
  const [spot, setSpot] = useState<Above | null>(null);
  const open = (pressed: Spot) => (pressed === "lineup" || pressed === "shirt" ? setPage(pressed) : setSpot(pressed));
  const known = typeof club === "object" ? club : null;
  useTitle(known ? clubName(t, known) : t("tab.club"));

  // Excluded meanwhile, or the club closed: the server knows which one is theirs now.
  const moved = own && (club === "gone" || (known !== null && !known.you));
  useEffect(() => {
    if (moved) void refresh();
  }, [moved, refresh]);

  if (club === "unreachable") return <Unreachable onRetry={load} />;
  if (club === "gone" && !moved) return <NotFound />;
  if (!known || moved) return <main aria-busy="true" />;
  const { inside } = known;
  const requests = inside?.requests ?? [];
  return (
    <main className="clubs one-club" data-page={page}>
      <div className="intro">
        <div className="standing">
          {known.league && <Link href={leaguePath(known.league)}>{t("home.place", { rank: known.league.rank, name: leagueName(t, known.league) })}</Link>}
          <p className="badge">{t(known.game !== null ? "clubs.gameRun" : known.open ? "club.open" : "club.closed")}</p>
        </div>
        <div className="sign">
          <h1>{clubName(t, known)}</h1>
          {known.game !== null && <p className="tagline">{clubLine(t, known)}</p>}
        </div>
        {inside && typeof progress === "object" && progress.progress.nextMatch && (
          <p className="soon">{t("home.kickOff")} <Countdown end={progress.progress.nextMatch.at} ahead={progress.ahead} /></p>
        )}
      </div>
      {!spot && <Refusal failure={failure} />}
      <Folders<"ground" | "chat" | "results" | "members">
        label={clubName(t, known)}
        current={page === "lineup" || page === "shirt" ? "ground" : page}
        onOpen={setPage}
        news={inside && unread ? "chat" : undefined}
        folders={[
          ["ground", t("club.ground"), "narrow"],
          ...(inside ? [["chat", t(unread ? "chat.unread" : "chat.open"), "narrow"] as const] : known.season ? [["results", t("club.results"), "narrow"] as const] : []),
          ["members", t("club.people", { count: requests.length > 0 ? ` (+${requests.length})` : "" }), "narrow"],
        ]}
      />
      <div className="club-house">
        <div className="plot">
          <Ground club={known} dresses={mayDress(known, player.nickname)} onOpen={open} />
          {inside && (
            <>
              <Chat club={known.id} page={page} onGone={() => void load()} />
              {page === "shirt" && <ShirtMaker club={known} player={player} act={act} sending={sending} onClose={() => setPage("ground")} />}
            </>
          )}
          {known.season && <Results season={known.season} />}
          <Lineup key={JSON.stringify([known.formation, inside?.tactic, inside?.lineup ?? known.eleven])} club={known} act={act} sending={sending} onClose={() => setPage("ground")} />
        </div>
        <div className="people">
          {requests.length > 0 && <Requests requests={requests} act={act} sending={sending} />}
          <Members club={known} nickname={player.nickname}>
            {(person) => known.you && known.game === null && may(known.you.role, "appoint") && person.nickname !== player.nickname && (
              <Manage person={person} tailor={inside?.tailors.includes(person.id) ?? false} act={act} sending={sending} />
            )}
          </Members>
        </div>
        {known.you && <Actions club={known} onLeave={() => setSpot("leave")} />}
      </div>
      {spot && (
        <Popup small title={t(TITLES[spot])} onClose={() => setSpot(null)}>
          <Refusal failure={failure} />
          {spot === "edit" ? known.crest && <Edit club={known} crest={known.crest} act={act} sending={sending} onDone={() => setSpot(null)} />
            : spot === "leave" ? <Leave club={known} />
            : spot === "donation" || spot === "stars" ? inside && <Donate currency={spot === "stars" ? "stars" : "coins"} club={known} inside={inside} act={act} sending={sending} />
            : (
              <div className={spot === "stadium" ? undefined : "upgrade-window"}>
                {spot !== "stadium" && <UpgradeScene level={known.levels[spot]} upgrade={spot} />}
                <UpgradeSheet club={known} inside={inside} act={act} sending={sending} upgrade={spot} />
              </div>
            )}
        </Popup>
      )}
      {!known.you && (
        <div className="office">
          <Join club={known} act={act} sending={sending} guest={guest} />
          {player.club && <Friendly club={known} />}
          <Link className="button plain" href="/clubs">{t("clubs.others")}</Link>
          {known.game === null && <Report target={{ kind: "club", id: known.id }} />}
        </div>
      )}
    </main>
  );
}
