import type { ReactNode } from "react";
import type { Outfit } from "../../../server/src/game/gear.ts";
import { repairLook, type Look } from "../../../server/src/look.ts";
import { Body, Layer } from "./body.tsx";
import { Eyes, FacialHair, Mouth, Nose } from "./face.tsx";
import { BackHair, FrontHair } from "./hair.tsx";
import { Ears, Neck, Skull } from "./head.tsx";
import { Group, Palette } from "./ink.tsx";
import type { Kit } from "./kit.tsx";

const NOTHING: Outfit = {};

interface CharacterProps {
  look: Look;
  /** Gear drawn on the body: for the people of the game, players show theirs nowhere. */
  outfit?: Outfit;
  /** That of the club, for a player. */
  shirt?: Kit;
  label: string;
  /** Clothes that no player can buy, over the body and under the head. */
  costume?: ReactNode;
  /** What is held, worn on the head or left at the feet. */
  children?: ReactNode;
}

/** Someone, drawn from the chosen look and what they wear. `label` is what a screen reader says. */
export function Character({ label, ...drawn }: CharacterProps) {
  return <svg className="character" viewBox="0 -16 320 534" role="img" aria-label={label}><Drawing {...drawn} /></svg>;
}

/** Head and shoulders, as on an identity card: the shirt goes down to the edge. */
export function Likeness({ label, ...drawn }: CharacterProps) {
  return <svg className="character" viewBox="0 -16 320 430" preserveAspectRatio="xMidYMax meet" role="img" aria-label={label}><Drawing {...drawn} /></svg>;
}

/** The head and shoulders only. Decorative: the name is written next to it. */
export function Portrait(drawn: Omit<CharacterProps, "label">) {
  return <svg className="portrait" viewBox="20 0 280 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><Drawing {...drawn} /></svg>;
}

/** From the hat to the number on the shirt. Decorative. */
export function Bust(drawn: Omit<CharacterProps, "label">) {
  return <svg viewBox="0 -16 320 405" aria-hidden="true"><Drawing {...drawn} /></svg>;
}

/** From the hat to the shoes. Decorative. */
export function Figure(drawn: Omit<CharacterProps, "label">) {
  return <svg viewBox="0 -16 320 534" aria-hidden="true"><Drawing {...drawn} /></svg>;
}

/** The drawing alone, 320 wide and 518 high, to stand in a larger one: soles at 160,505. */
export function Drawing({ look, outfit = NOTHING, shirt, costume, children }: Omit<CharacterProps, "label">) {
  const choices = repairLook(look);
  return (
    <Palette skin={choices.skin} hairColor={choices.hairColor} shirt={shirt?.cloth}>
      <Group x={160} y={314} scale={0.68}>
        <Body outfit={outfit} shirt={shirt} />
        {costume}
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
      {children}
    </Palette>
  );
}
