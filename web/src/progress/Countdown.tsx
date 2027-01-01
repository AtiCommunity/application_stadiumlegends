import { useEffect, useState } from "react";

/** Time left until `end`, on the server's clock. Not announced: a screen reader reads it on demand. */
export function Countdown({ end, ahead }: { end: string; ahead: number }) {
  const left = () => Math.max(0, Math.ceil((Date.parse(end) - ahead - Date.now()) / 1000));
  const [, tick] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => tick((count) => count + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  const seconds = left();
  return <span role="timer" className="countdown">{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}</span>;
}
