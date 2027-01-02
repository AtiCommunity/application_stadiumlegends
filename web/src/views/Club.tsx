import { useEffect, useState } from "react";
import type { Club as ClubState, Player } from "../../../server/src/api.ts";
import { Actions, type ClubAction } from "../clubs/Actions.tsx";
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

/** For those who chose this club: asks once more, and says what it costs. */
function Leave({ club, act, sending }: PartProps) {
  const { t } = useLocale();
  const leave = async () => {
    if (await act("POST", "/api/club/leave")) navigate("/club");
  };
  return (
    <div className="upgrade">
      <p>{t("club.leave.text", { club: clubName(t, club) })}</p>
      {club.you?.role === "president" && <p>{t("club.leave.president")}</p>}
      <button type="button" className="button" aria-disabled={sending} onClick={() => void leave()}>{t("club.leave.confirm")}</button>
    </div>
  );
}

type Page = "ground" | "members" | "actions" | "lineup" | "shirt";
/** What opens above the screen. */
type Above = Exclude<Spot | ClubAction, "lineup" | "shirt">;
const TITLES = { donation: "money.title", stars: "money.stars", edit: "edit.open", leave: "club.leave.title", chat: "chat.title", coach: "upgrade.coach", manager: "upgrade.manager", stadium: "upgrade.stadium" } as const satisfies Record<Above, MessageKey>;

/** A club: one's own without `id`. */
export function Club({ player, guest, id }: { player: Player; guest: boolean; id?: number }) {
  const { t } = useLocale();
  const { refresh } = usePlayer();
  const { known: progress } = useProgress();
  const { club, load, act, sending, failure } = useClub(id ?? player.club.id);
  const [page, setPage] = useState<Page>("ground");
  const [spot, setSpot] = useState<Above | null>(null);
  const open = (pressed: Spot | ClubAction) => (pressed === "lineup" || pressed === "shirt" ? setPage(pressed) : setSpot(pressed));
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
        <Folders<"ground" | "members" | "actions">
          label={clubName(t, known)}
          current={page === "members" || page === "actions" ? page : "ground"}
          onOpen={setPage}
          folders={[
            ["ground", t("club.ground"), "narrow"],
            ["members", t("club.people", { count: requests.length > 0 ? ` (+${requests.length})` : "" }), "narrow"],
            ["actions", t("club.actions.short"), "narrow"],
          ]}
        />
      )}
      <div className="club-house">
        <div className="plot">
          <Ground club={known} dresses={mayDress(known, player.nickname)} onOpen={open} />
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
        {known.you && <Actions club={known} dresses={mayDress(known, player.nickname)} onOpen={open} />}
      </div>
      {spot && (
        <Popup small title={t(TITLES[spot])} onClose={() => setSpot(null)}>
          {failure && <p className="failure" role="alert">{t(failure)}</p>}
          {spot === "edit" ? known.crest && <Edit club={known} crest={known.crest} act={act} sending={sending} onDone={() => setSpot(null)} />
            : spot === "chat" ? <Chat club={known.id} onGone={() => {
              setSpot(null);
              void load();
            }} />
            : spot === "leave" ? <Leave club={known} act={act} sending={sending} />
            : !inside ? null
            : spot === "donation" || spot === "stars" ? <Donate currency={spot === "stars" ? "stars" : "coins"} club={known} inside={inside} act={act} sending={sending} />
            : <UpgradeSheet club={known} inside={inside} act={act} sending={sending} upgrade={spot} />}
        </Popup>
      )}
      {!known.you && (
        <div className="office">
          <Join club={known} act={act} sending={sending} guest={guest} />
          <Friendly club={known} />
          <Link className="button plain" href="/clubs">{t("clubs.others")}</Link>
          {known.game === null && <Report target={{ kind: "club", id: known.id }} />}
        </div>
      )}
    </main>
  );
}
