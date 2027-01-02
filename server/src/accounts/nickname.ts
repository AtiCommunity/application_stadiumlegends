import { REFUSED_ANYWHERE, REFUSED_NAMES, REFUSED_NAMES_ANYWHERE, REFUSED_WORDS } from "./refused-words.ts";

const MIN = 3;
const MAX = 20;

// Letters written in Latin script, digits and a few separators.
const ALLOWED = /^(?:(?=\p{L})\p{Script=Latin}|[0-9 _'-])+$/u;
const SEPARATORS = /[ _'-]+/;

// Letters that Unicode does not split into a plain letter and an accent.
const PLAIN: Record<string, string> = { ß: "ss", æ: "ae", œ: "oe", ø: "o", ł: "l", đ: "d", ð: "d", þ: "th", ı: "i" };

const simplify = (text: string) =>
  text.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().replace(/[ßæœøłđðþı]/g, (letter) => PLAIN[letter]!);

const DISGUISES: Record<string, string> = { 0: "o", 1: "i", 3: "e", 4: "a", 5: "s", 7: "t" };
const unmask = (text: string) => text.replace(/[013457]/g, (digit) => DISGUISES[digit]!);

/** The same word as it may have been meant: digits as letters, drawn-out letters shortened to one or two. */
function readings(text: string): string[] {
  return [text, unmask(text)].flatMap((word) => ["$1$1", "$1"].map((kept) => word.replace(/(.)\1{2,}/g, kept)));
}

const uses = (words: string[], refused: string[]) =>
  words.flatMap(readings).flatMap((word) => [word, word.replace(/s$/, "")]).some((word) => refused.includes(word));
const contains = (word: string, refused: string[]) => readings(word).some((text) => refused.some((part) => text.includes(part)));

function isRefused(simple: string): boolean {
  const words = simple.split(SEPARATORS).filter((word) => word !== "");
  const whole = words.join("");
  return uses([...words, whole], [...REFUSED_WORDS, ...REFUSED_NAMES]) || contains(whole, [...REFUSED_ANYWHERE, ...REFUSED_NAMES_ANYWHERE]);
}

/** Whether a sentence holds an insult. Words are never read together: two innocent ones could make up a bad one. */
export function isRude(sentence: string): boolean {
  const words = simplify(sentence.replace(/\p{Cf}/gu, "")).split(/[^\p{L}\p{N}]+/u).filter((word) => word !== "");
  return uses(words, REFUSED_WORDS) || words.some((word) => contains(word, REFUSED_ANYWHERE));
}

/** What two names that look the same have in common. */
export const keyOf = (name: string): string => simplify(name).split(SEPARATORS).join("");

/** The nickname as shown, and its key: two nicknames with the same key are the same. Otherwise, why it is refused. */
export function checkNickname(raw: string, max = MAX): { nickname: string; key: string } | "length" | "characters" | "refused" {
  const nickname = raw.normalize("NFC").replaceAll("\u2019", "'").replace(/ +/g, " ").trim();
  const length = [...nickname].length;
  if (length < MIN || length > max) return "length";
  if (!ALLOWED.test(nickname)) return "characters";
  const key = keyOf(nickname);
  if (key === "") return "characters";
  return isRefused(simplify(nickname)) ? "refused" : { nickname, key };
}
