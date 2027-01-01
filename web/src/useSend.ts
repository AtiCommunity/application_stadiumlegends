import { useRef, useState } from "react";
import type { MessageKey } from "./i18n/index.ts";
import { errorKey } from "./session/api.ts";

/** Runs one request at a time, whatever the number of taps, and keeps the text of its failure. */
export function useSend() {
  const running = useRef(false);
  const [sending, setSending] = useState(false);
  const [failure, setFailure] = useState<MessageKey | null>(null);

  /** Answers true when the request succeeded. */
  const send = async (request: () => Promise<unknown>): Promise<boolean> => {
    if (running.current) return false;
    running.current = true;
    setSending(true);
    setFailure(null);
    try {
      await request();
      return true;
    } catch (error) {
      setFailure(errorKey(error));
      return false;
    } finally {
      running.current = false;
      setSending(false);
    }
  };

  return { send, sending, failure };
}
