export const en = {
  "app.name": "Stadium Legends",
  "app.title": "{page} · Stadium Legends",
  "language.label": "Language",
  "home.tagline": "Your career starts on the bench.",
  "notFound.title": "This page was sent off.",
  "notFound.home": "Back to the pitch",
} as const;

export type MessageKey = keyof typeof en;
