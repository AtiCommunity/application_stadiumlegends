import type { ReactNode } from "react";
import type { Progress, Shop } from "../../../server/src/api.ts";
import { useLocale } from "../i18n/useLocale.tsx";
import type { useProgress } from "./useProgress.tsx";
import type { useShop } from "./useShop.ts";

interface ShopGateProps {
  shop: ReturnType<typeof useShop>["shop"];
  known: ReturnType<typeof useProgress>["known"];
  onRetry(): Promise<void>;
  children(shop: Shop, progress: Progress): ReactNode;
}

/** Shows its content once the server has answered. Without the progress, the status above already offers to try again. */
export function ShopGate({ shop, known, onRetry, children }: ShopGateProps) {
  const { t } = useLocale();
  if (typeof known === "string" || shop === "loading") return <div aria-busy={known !== "unreachable"} />;
  if (shop === "unreachable") {
    return (
      <>
        <p>{t("error.unreachable")}</p>
        <button type="button" className="button" onClick={() => void onRetry()}>{t("error.retry")}</button>
      </>
    );
  }
  return children(shop, known.progress);
}
