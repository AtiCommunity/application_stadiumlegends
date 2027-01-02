/** How a player plays, whatever the club asks. The site reads it too. */
export const PASSING_STYLES = ["short", "mixed", "long"] as const;
export type PassingStyle = (typeof PASSING_STYLES)[number];
export const TACKLING_STYLES = ["soft", "normal", "hard"] as const;
export type TacklingStyle = (typeof TACKLING_STYLES)[number];

export interface Styles {
  passingStyle: PassingStyle;
  tacklingStyle: TacklingStyle;
}
