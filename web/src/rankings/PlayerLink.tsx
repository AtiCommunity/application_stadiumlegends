import { Link } from "../navigation.tsx";

/** The name of a real player, which opens their profile. */
export const PlayerLink = ({ nickname }: { nickname: string }) =>
  <Link href={`/players/${encodeURIComponent(nickname)}`}><strong>{nickname}</strong></Link>;
