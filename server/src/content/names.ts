import { createRandom } from "../game/random.ts";
import { COUNTRIES } from "./countries.ts";

/** Names of the fictional players. They read the same in both languages and say nothing about gender. */
export const FIRST_NAMES = [
  "Alex", "Andy", "Bibi", "Billie", "Camille", "Charlie", "Coco", "Dany", "Dodo", "Fifi",
  "Frankie", "Gaby", "Gigi", "Jessie", "Jojo", "Kiki", "Kim", "Lolo", "Lou", "Lulu",
  "Max", "Mika", "Mimi", "Momo", "Morgan", "Nini", "Noa", "Nono", "Pat", "Riri",
  "Robin", "Roro", "Sacha", "Sam", "Teddy", "Toto", "Vic", "Vivi", "Ziggy", "Zuzu",
] as const;

export const LAST_NAMES = [
  "Baguette", "Banana", "Bandage", "Biceps", "Bingo", "Blabla", "Bonbon", "Boomerang", "Cactus", "Catastrophe",
  "Chorizo", "Confetti", "Corner", "Crampon", "Domino", "Dribble", "Fanfare", "Fiasco", "Karaoke", "Ketchup",
  "Mayonnaise", "Moustache", "Omelette", "Patatras", "Penalty", "Ping-Pong", "Pivot", "Pompon", "Pyjama", "Rotula",
  "Sandwich", "Saxophone", "Siesta", "Tibia", "Toboggan", "Tombola", "Tornado", "Trombone", "Volley", "Zigzag",
] as const;

/** `random` answers a number from 0 included to 1 excluded. */
export function fictionalName(random: () => number): string {
  const pick = (names: readonly string[]) => names[Math.floor(random() * names.length)]!;
  return `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`;
}

export const ELEVEN = 11;

/** The substitutes of a club run by players, one for each place of its formation: always the same ones, without storing them. */
export function elevenNames(club: number): string[] {
  const random = createRandom(`substitutes ${club}`);
  const names = new Set<string>();
  while (names.size < ELEVEN) names.add(fictionalName(random));
  return [...names];
}

/** Where most fictional players come from, so that the countries of most readers have some company. */
export const USUAL_COUNTRIES = [
  "AR", "BE", "BR", "CA", "CH", "CI", "CM", "DE", "DZ", "ES", "FR", "GB", "IE", "IT", "JP", "MA", "MX", "NL", "PL", "PT", "SN", "TN", "TR", "US",
] as const;
const USUAL_SHARE = 0.75;

/** `random` answers a number from 0 included to 1 excluded. */
export function fictionalCountry(random: () => number): string {
  const countries = random() < USUAL_SHARE ? USUAL_COUNTRIES : COUNTRIES;
  return countries[Math.floor(random() * countries.length)]!;
}
