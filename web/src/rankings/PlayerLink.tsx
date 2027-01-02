import { Link } from "../navigation.tsx";

/** The name of a real player, which opens their profile. */
export const PlayerLink = ({ nickname }: { nickname: string }) =>
  <Link href={`/players/${encodeURIComponent(nickname)}`}><strong>{nickname}</strong></Link>;

/** The same for a player of the game: their name may not be unique, their place in a club is. */
export const CharacterLink = ({ name, club, place }: { name: string; club: number; place: number }) =>
  <Link href={`/characters/${club}/${place}`}><strong>{name}</strong></Link>;
