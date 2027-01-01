/**
 * Words no nickname may use, in English and French, without accents nor capitals.
 * This list only exists to refuse them.
 */

/** Refused even inside a longer word: nothing innocent contains them. */
export const REFUSED_ANYWHERE = [
  "asshole", "bitch", "bougnoul", "connard", "connasse", "encule", "enculer", "faggot", "fuck", "hitler", "motherfuck",
  "nigger", "nigga", "pedophile", "petasse", "putain", "salope", "stadiumlegend", "suceur", "whore", "youpin",
];

/** Refused as a whole word only, singular or plural: many innocent words contain them. */
export const REFUSED_WORDS = [
  "admin", "administrator", "administrateur", "bamboula", "batard", "bite", "bicot", "chink", "cock", "couille", "cunt", "dick",
  "fag", "gook", "gouine", "kike", "moderator", "moderateur", "nazi", "negre", "negresse", "negro", "paki", "pd", "pede", "penis",
  "porn", "porno", "pussy", "pute", "raciste", "rape", "rapist", "salaud", "slut", "spic", "support", "tapette", "tranny", "travelo",
  "twat", "vagin", "vagina", "viol", "violeur", "wanker",
];
