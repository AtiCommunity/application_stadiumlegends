import type { ReactNode } from "react";

interface ActionProps {
  /** Identifier of the title of what the button is about. */
  about: string;
  /** Why it cannot be done. */
  obstacle?: string | null;
  /** Nothing to explain: something else is going on. */
  busy?: boolean;
  plain?: boolean;
  pressed?: boolean;
  onPress(): void;
  children: ReactNode;
}

/** A button in a list of things. Out of reach, it stays focusable and says why. */
export function Action({ about, obstacle = null, busy = false, plain = false, pressed, onPress, children }: ActionProps) {
  const blocked = busy || obstacle !== null;
  return (
    <>
      {obstacle && <p className="obstacle" id={`${about}-obstacle`}>{obstacle}</p>}
      <button
        type="button"
        className={plain ? "button plain" : "button"}
        aria-pressed={pressed}
        aria-disabled={blocked}
        aria-describedby={obstacle ? `${about} ${about}-obstacle` : about}
        onClick={() => {
          if (!blocked) onPress();
        }}
      >
        {children}
      </button>
    </>
  );
}
