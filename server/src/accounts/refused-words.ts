/**
 * Words no nickname nor message may use, in English and French, without accents nor capitals.
 * This list only exists to refuse them.
 */

/** Refused even inside a longer word: nothing innocent contains them. */
export const REFUSED_ANYWHERE = [
  "asshole", "bitch", "bougnoul", "connard", "connasse", "encule", "enculer", "faggot", "fuck", "hitler", "motherfuck",
  "nigger", "nigga", "pedophile", "petasse", "putain", "salope", "suceur", "whore", "youpin",
];

/** Refused as a whole word only, singular or plural: many innocent words contain them. */
export const REFUSED_WORDS = [
  "bamboula", "batard", "bicot", "chink", "cock", "couille", "cunt", "dick",
  "fag", "gook", "gouine", "kike", "nazi", "negre", "negresse", "negro", "paki", "pd", "pede", "penis",
  "porn", "porno", "pussy", "pute", "raciste", "rape", "rapist", "salaud", "slut", "spic", "tapette", "tranny", "travelo",
  "twat", "vagin", "vagina", "viol", "violeur", "wanker",
];

/** Refused in names only, as a whole word: those who pretend to run the game, and what is innocent in a sentence. */
export const REFUSED_NAMES = ["admin", "administrator", "administrateur", "bite", "moderator", "moderateur", "support"];

/** Refused in names only, even inside a longer word. */
export const REFUSED_NAMES_ANYWHERE = ["stadiumlegend"];
