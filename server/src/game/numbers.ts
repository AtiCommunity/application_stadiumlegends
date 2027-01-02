/**
 * The numbers of a side, in the order of its formation: real players have their own, null is for a player of the game.
 * Those wear the number of their place, or the lowest free one from 12 on when a member of the club has it.
 */
export function numberSide(own: readonly (number | null)[], members: readonly number[]): number[] {
  const taken = new Set(members);
  for (const number of own) if (number !== null) taken.add(number);
  return own.map((number, place) => {
    if (number !== null) return number;
    let free = place + 1;
    if (taken.has(free)) for (free = 12; taken.has(free) || free <= own.length; free++);
    taken.add(free);
    return free;
  });
}
