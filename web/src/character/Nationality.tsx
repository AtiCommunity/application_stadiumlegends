import { useMemo } from "react";
import { useLocale } from "../i18n/useLocale.tsx";
import { countriesIn, countryName, flagOf } from "./countries.ts";

/** Decoration only: the name of the country is always beside it. */
export const Flag = ({ country }: { country: string }) => <img className="flag" src={flagOf(country)} width="24" height="16" alt="" />;

export function Nationality({ country }: { country: string }) {
  const { locale } = useLocale();
  return <span className="nationality"><Flag country={country} /> {countryName(country, locale)}</span>;
}

/** `country` is null for those who have never said: nothing is chosen in their place. */
export function NationalityChoice({ country, onChange }: { country: string | null; onChange(country: string): void }) {
  const { t, locale } = useLocale();
  const countries = useMemo(() => countriesIn(locale), [locale]);
  return (
    <div className="field">
      <label htmlFor="nationality">{t("nationality.label")}</label>
      <div className="country">
        {country && <Flag country={country} />}
        <select id="nationality" value={country ?? ""} onChange={(event) => onChange(event.target.value)}>
          {country === null && <option value="" disabled>{t("nationality.choose")}</option>}
          {countries.map(({ code, name }) => <option key={code} value={code}>{name}</option>)}
        </select>
      </div>
    </div>
  );
}
