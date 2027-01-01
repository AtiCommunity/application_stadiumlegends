import type { Outfit } from "../../../server/src/game/gear.ts";
import { repairLook, type Look } from "../../../server/src/look.ts";
import { Body, Layer } from "./body.tsx";
import { Eyes, FacialHair, Mouth, Nose } from "./face.tsx";
import { BackHair, FrontHair } from "./hair.tsx";
import { Ears, Neck, Skull } from "./head.tsx";
import { Group, Palette } from "./ink.tsx";

const NOTHING: Outfit = {};

/** The player, drawn from the chosen look and the gear worn. `label` is what a screen reader says. */
export function Character({ look, outfit = NOTHING, label }: { look: Look; outfit?: Outfit; label: string }) {
  const choices = repairLook(look);
  return (
    <svg className="character" viewBox="0 -16 320 534" role="img" aria-label={label}>
      <Palette skin={choices.skin} hairColor={choices.hairColor}>
        <Group x={160} y={314} scale={0.68}>
          <Body outfit={outfit} />
        </Group>
        <Group x={160} y={316} scale={0.72}>
          <Neck />
        </Group>
        <Group x={160} y={194}>
          <BackHair hair={choices.hair} />
          <Ears ears={choices.ears} />
          <Skull head={choices.head} />
          <Eyes eyes={choices.eyes} skin={choices.skin} />
          <Mouth mouth={choices.mouth} skin={choices.skin} />
          <FacialHair facialHair={choices.facialHair} />
          <Nose nose={choices.nose} />
          <FrontHair hair={choices.hair} />
          <Layer slot="head" outfit={outfit} />
        </Group>
      </Palette>
    </svg>
  );
}
