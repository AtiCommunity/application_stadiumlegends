/** Every e-mail of the game, in both languages. */
import type { Locale } from "../api.ts";

interface Message {
  subject: string;
  text: string;
}

type Kind = "confirm" | "exists" | "reset";

export const MESSAGES: Record<Locale, Record<Kind, (link: string) => Message>> = {
  en: {
    confirm: (link) => ({
      subject: "Sign your Stadium Legends contract",
      text: `Hello,

The contract is ready, only your signature is missing. Open this link within 24 hours to keep your player for good:

${link}

You did not sign up for Stadium Legends? Ignore this message: nothing happens without the link.

The Stadium Legends kit manager
`,
    }),
    exists: (link) => ({
      subject: "You already play for Stadium Legends",
      text: `Hello,

Someone tried to sign up with this address, but it already has a player. If it was you, log in here, or ask for a new password there:

${link}

If it was not you, ignore this message: nothing has changed.

The Stadium Legends kit manager
`,
    }),
    reset: (link) => ({
      subject: "Your new Stadium Legends password",
      text: `Hello,

Your password stayed in the other team's dressing room? Open this link within the hour to choose a new one:

${link}

You did not ask for anything? Ignore this message: your password has not changed.

The Stadium Legends kit manager
`,
    }),
  },
  fr: {
    confirm: (link) => ({
      subject: "Signe ton contrat avec Stadium Legends",
      text: `Bonjour,

Le contrat est prêt, il ne manque que ta signature. Ouvre ce lien dans les 24 heures pour garder ton joueur pour de bon :

${link}

Cette inscription ne vient pas de toi ? Ignore ce message : rien ne se passe sans le lien.

L'intendance de Stadium Legends
`,
    }),
    exists: (link) => ({
      subject: "Tu joues déjà pour Stadium Legends",
      text: `Bonjour,

Quelqu'un a voulu s'inscrire avec cette adresse, mais elle a déjà un joueur. Si c'était toi, connecte-toi ici, ou demandes-y un nouveau mot de passe :

${link}

Si ce n'était pas toi, ignore ce message : rien n'a changé.

L'intendance de Stadium Legends
`,
    }),
    reset: (link) => ({
      subject: "Ton nouveau mot de passe Stadium Legends",
      text: `Bonjour,

Ton mot de passe est resté dans le vestiaire adverse ? Ouvre ce lien dans l'heure pour en choisir un autre :

${link}

Tu n'as rien demandé ? Ignore ce message : ton mot de passe n'a pas changé.

L'intendance de Stadium Legends
`,
    }),
  },
};
