import { useEffect, useState } from "react";
import type { Club as ClubState, Player } from "../../../server/src/api.ts";
import { Confirmation } from "../account/Confirmation.tsx";
import { placesOf } from "../clubs/ClubRow.tsx";
import { Chat } from "../clubs/Chat.tsx";
import { Edit } from "../clubs/Edit.tsx";
import { Friendly } from "../clubs/Friendly.tsx";
import { Ground, type Spot } from "../clubs/Ground.tsx";
import { Lineup } from "../clubs/Lineup.tsx";
import { Log } from "../clubs/Log.tsx";
import { Manage } from "../clubs/Manage.tsx";
import { Members } from "../clubs/Members.tsx";
import { Donate, UpgradeSheet } from "../clubs/Money.tsx";
import { Requests } from "../clubs/Requests.tsx";
import { mayDress, ShirtMaker } from "../clubs/ShirtMaker.tsx";
import { SignFirst } from "../clubs/SignFirst.tsx";
import { useClub, type Acting } from "../clubs/useClub.tsx";
import { may } from "../../../server/src/game/club.ts";
import { useLocale } from "../i18n/useLocale.tsx";
import { clubLine, clubName } from "../matches/club.ts";
import { Report } from "../moderation/Report.tsx";
import { Folders } from "../Folders.tsx";
import { Popup } from "../Popup.tsx";
import { Link, navigate } from "../navigation.tsx";
import { Countdown } from "../progress/Countdown.tsx";
import { useProgress } from "../progress/useProgress.tsx";
import { leagueName, leaguePath } from "../rankings/league.ts";
import { usePlayer } from "../session/usePlayer.tsx";
import { useTitle } from "../useTitle.ts";
import { NotFound } from "./NotFound.tsx";
import { Unreachable } from "./Unreachable.tsx";

interface PartProps extends Acting {
  club: ClubState;
}

/** For visitors: joining, asking, or why it is not possible. */
function Join({ club, act, sending, guest }: PartProps & { guest: boolean }) {
  const { t, locale } = useLocale();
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
    <button type="button" className="button big" aria-disabled={sending} onClick={() => void act("POST", `/api/clubs/${club.id}/join`)}>
      {t(club.open ? "club.join" : "club.ask")}
    </button>
  );
}

/** For those who chose this club. */
function Leave({ club, act, sending }: PartProps) {
  const { t } = useLocale();
  const [asking, setAsking] = useState(false);
  const leave = async () => {
    if (await act("POST", "/api/club/leave")) navigate("/club");
  };
  if (!asking) return <button type="button" className="quiet" onClick={() => setAsking(true)}>{t("club.leave")}</button>;
  return (
    <Confirmation title={t("club.leave.title")} confirm={t("club.leave.confirm")} sending={sending} onConfirm={() => void leave()} onCancel={() => setAsking(false)}>
      <p>{t("club.leave.text", { club: clubName(t, club) })}</p>
      {club.you?.role === "president" && <p>{t("club.leave.president")}</p>}
    </Confirmation>
  );
}

type Page = "ground" | "members" | "lineup" | "shirt";

/** A club: one's own without `id`. */
export function Club({ player, guest, id }: { player: Player; guest: boolean; id?: number }) {
  const { t } = useLocale();
  const { refresh } = usePlayer();
  const { known: progress } = useProgress();
  const { club, load, act, sending, failure } = useClub(id ?? player.club.id);
  const [page, setPage] = useState<Page>("ground");
  const [spot, setSpot] = useState<Exclude<Spot, "lineup" | "shirt"> | null>(null);
  const [chatting, setChatting] = useState(false);
  const known = typeof club === "object" ? club : null;
  useTitle(known ? clubName(t, known) : t("tab.club"));

  // Excluded meanwhile, or the club closed: the server knows which one is theirs now.
  const moved = id === undefined && (club === "gone" || (known !== null && !known.you));
  useEffect(() => {
    if (moved) void refresh();
  }, [moved, refresh]);

  if (club === "unreachable") return <Unreachable onRetry={load} />;
  if (club === "gone" && !moved) return <NotFound />;
  if (!known || moved) return <main aria-busy="true" />;
  const { inside } = known;
  const requests = inside?.requests ?? [];
  return (
    <main className="clubs one-club" data-page={inside ? page : undefined}>
      <div className="intro">
        <div className="standing">
          {known.league && <Link href={leaguePath(known.league)}>{t("home.place", { rank: known.league.rank, name: leagueName(t, known.league) })}</Link>}
          <p className="badge">{t(known.game !== null ? "clubs.gameRun" : known.open ? "club.open" : "club.closed")}</p>
        </div>
        <div className="sign">
          <h1>{clubName(t, known)}</h1>
          {known.game !== null && <p className="tagline">{clubLine(t, known)}</p>}
        </div>
        {inside && typeof progress === "object" && (
          <p className="soon">{t("home.kickOff")} <Countdown end={progress.progress.nextMatch.at} ahead={progress.ahead} /></p>
        )}
      </div>
      {failure && !spot && <p className="failure" role="alert">{t(failure)}</p>}
      {inside && (
        <Folders<"ground" | "members">
          label={clubName(t, known)}
          current={page === "members" ? page : "ground"}
          onOpen={setPage}
          folders={[
            ["ground", t("club.ground"), "narrow"],
            ["members", t("club.people", { count: requests.length > 0 ? ` (+${requests.length})` : "" }), "narrow"],
          ]}
        />
      )}
      <div className="club-house">
        <div className="plot">
          <Ground club={known} dresses={mayDress(known, player.nickname)} onOpen={(pressed) => (pressed === "lineup" || pressed === "shirt" ? setPage(pressed) : setSpot(pressed))} />
          {inside && (
            <>
              <Log club={known} movements={inside.movements} />
              {page === "shirt" && <ShirtMaker club={known} player={player} act={act} sending={sending} onClose={() => setPage("ground")} />}
              <Lineup key={JSON.stringify([inside.formation, inside.tactic, inside.lineup])} club={known} inside={inside} act={act} sending={sending} onClose={() => setPage("ground")} />
            </>
          )}
        </div>
        <div className="people">
          {requests.length > 0 && <Requests requests={requests} act={act} sending={sending} />}
          <Members club={known} nickname={player.nickname}>
            {(person) => known.you && known.game === null && may(known.you.role, "appoint") && person.nickname !== player.nickname && (
              <Manage person={person} tailor={inside?.tailors.includes(person.id) ?? false} act={act} sending={sending} />
            )}
          </Members>
        </div>
      </div>
      {inside && spot && (
        <Popup small title={t(spot === "donation" ? "money.title" : spot === "stars" ? "money.stars" : `upgrade.${spot}`)} onClose={() => setSpot(null)}>
          {failure && <p className="failure" role="alert">{t(failure)}</p>}
          {spot === "donation" || spot === "stars"
            ? <Donate currency={spot === "stars" ? "stars" : "coins"} club={known} inside={inside} act={act} sending={sending} />
            : <UpgradeSheet club={known} inside={inside} act={act} sending={sending} upgrade={spot} />}
        </Popup>
      )}
      {known.you && chatting && (
        <Popup small title={t("chat.title")} onClose={() => setChatting(false)}>
          <Chat club={known.id} onGone={() => {
            setChatting(false);
            void load();
          }} />
        </Popup>
      )}
      <div className="office">
        {known.you && <button type="button" className="button" onClick={() => setChatting(true)}>{t("chat.open")}</button>}
        {!known.you && <Join club={known} act={act} sending={sending} guest={guest} />}
        {!known.you && <Friendly club={known} />}
        {known.you?.hired && (
          <>
            <p>{t("club.hired")}</p>
            <Link className="button" href="/clubs">{t("clubs.find")}</Link>
          </>
        )}
        {known.you && may(known.you.role, "edit") && <Edit club={known} act={act} sending={sending} />}
        {!known.you?.hired && <Link className="button plain" href="/clubs">{t("clubs.others")}</Link>}
        {known.you && !known.you.hired && <Leave club={known} act={act} sending={sending} />}
        {!known.you && known.game === null && <Report target={{ kind: "club", id: known.id }} />}
      </div>
    </main>
  );
}
