/** Colours a player can choose. */
interface SkinTone {
  light: string;
  middle: string;
  dark: string;
  nose: string;
  noseDark: string;
  lid: string;
  lips: string;
}

const tone = (light: string, middle: string, dark: string, nose: string, noseDark: string, lid: string, lips: string): SkinTone =>
  ({ light, middle, dark, nose, noseDark, lid, lips });

/** One per choice of `skin` in server/src/look.ts. The nose is always a little red: it spends its winters outdoors. */
export const SKIN_TONES: readonly SkinTone[] = [
  tone("#ffc89a", "#ee9f6c", "#c9713f", "#ee7f5a", "#b94a33", "#d98355", "#cf5a55"),
  tone("#ffe3cf", "#f7bfa0", "#d98c6c", "#f59a88", "#c65f55", "#e6a184", "#dd6f70"),
  tone("#f7cf9c", "#dfa468", "#b0713c", "#de8550", "#a5512f", "#c88a50", "#bd5b48"),
  tone("#e0a26b", "#bd7844", "#8b4e28", "#c56a42", "#8a3f24", "#a46433", "#9f4a3a"),
  tone("#c28352", "#995d33", "#693a1c", "#a85a38", "#6f321d", "#824b27", "#7f3a2c"),
  tone("#99674a", "#70442d", "#482718", "#85482f", "#55281a", "#5d3624", "#63302a"),
];

/** Light and dark ends, one pair per choice of `hairColor`. */
export const HAIR_COLORS: readonly (readonly [string, string])[] = [
  ["#b8672c", "#5c2a12"],
  ["#4a4657", "#1c1926"],
  ["#ffe27a", "#c98a1e"],
  ["#ff8a3a", "#b63c10"],
  ["#aeb6c2", "#636c7c"],
  ["#ffffff", "#b9c6dc"],
  ["#ff8fd0", "#b92f86"],
  ["#8be04a", "#2c8420"],
];
