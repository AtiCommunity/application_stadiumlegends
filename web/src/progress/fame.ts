/** What people call a player, from this level of popularity on. Its words are `fame.0` and so on. */
const FROM = [1, 2, 3, 5, 7, 10, 15, 20, 30, 50] as const;

export type Fame = `fame.${0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9}`;

export const fameOf = (level: number): Fame => `fame.${Math.max(0, FROM.findLastIndex((from) => level >= from))}` as Fame;
