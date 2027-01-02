import { useLocale } from "./i18n/useLocale.tsx";

/** When something happened: the time, after the day if it was not today. */
export function useWhen(): (at: string) => string {
  const { locale } = useLocale();
  return (at) => {
    const date = new Date(at);
    const today = date.toDateString() === new Date().toDateString();
    return new Intl.DateTimeFormat(locale, { ...(!today && { day: "numeric", month: "short" }), hour: "numeric", minute: "2-digit" }).format(date);
  };
}
