/** The locker and the looks of the player, in a window above the screen. */
import { useState } from "react";
import type { Player } from "../../../server/src/api.ts";
import { useLocale } from "../i18n/useLocale.tsx";
import { Link, usePath } from "../navigation.tsx";
import { Popup } from "../Popup.tsx";
import { Locker } from "../progress/Locker.tsx";
import { Sheet } from "../progress/PlayerSheet.tsx";
import { ShopGate } from "../progress/ShopGate.tsx";
import { useProgress } from "../progress/useProgress.tsx";
import { useShop } from "../progress/useShop.ts";
import { Looks } from "./Looks.tsx";
import { Refusal } from "../Refusal.tsx";

export type Side = "gear" | "looks";

interface WardrobeProps {
  player: Player;
  /** The side to open. */
  first?: Side;
  onClose(): void;
  /** What is for sale and owned, for a screen that shows it too. */
  store: ReturnType<typeof useShop>;
}

/** For a screen that sells nothing. */
export function OwnWardrobe(props: Omit<WardrobeProps, "store">) {
  return <Wardrobe {...props} store={useShop()} />;
}

export function Wardrobe({ player, first = "gear", onClose, store: { shop, load, deal, sending, failure } }: WardrobeProps) {
  const { t } = useLocale();
  const { known } = useProgress();
  const path = usePath();
  const [side, setSide] = useState(first);
  if (side === "looks") {
    // Back to the locker, or to the screen for who came straight here.
    const leave = first === "looks" ? undefined : () => setSide("gear");
    return (
      <Popup title={t("wardrobe.looks")} layout="studio" onBack={leave} onClose={onClose}>
        {(close) => <Looks player={player} onDone={leave ?? close} />}
      </Popup>
    );
  }
  return (
    <Popup title={t("look.title")} onClose={onClose}>
      <Sheet player={player} slots={false} onLooks={() => setSide("looks")} />
      <div className="panel">
        <Refusal failure={failure} />
        <ShopGate shop={shop} known={known} onRetry={load}>
          {({ owned }, progress) => (
            <Locker
              owned={owned}
              player={player}
              progress={progress}
              deal={deal}
              sending={sending}
              empty={(
                <>
                  <p>{t("wardrobe.empty")}</p>
                  {path !== "/shop" && <Link className="button big" href="/shop">{t("wardrobe.shop")}</Link>}
                </>
              )}
            />
          )}
        </ShopGate>
      </div>
    </Popup>
  );
}
