import { SKILLS_OF } from "../../../server/src/game/skills.ts";
import type { Position } from "../../../server/src/look.ts";
import { useLocale } from "../i18n/useLocale.tsx";
import { Sign } from "./PositionChoice.tsx";

/** What a position is about, and what each of its five skills is for: enough to choose before the first match. */
export function PositionSheet({ position }: { position: Position }) {
  const { t } = useLocale();
  return (
    <section className="position-sheet" aria-labelledby="position-sheet">
      <Sign position={position} />
      <div>
        <h2 id="position-sheet">{t(`position.${position}`)}</h2>
        <p>{t(`position.${position}.line`)}</p>
      </div>
      <ul>
        {SKILLS_OF[position].map((skill) => (
          <li key={skill}><strong>{t(`skill.${skill}`)}</strong> <small>{t(`skill.${skill}.use`)}</small></li>
        ))}
      </ul>
    </section>
  );
}
