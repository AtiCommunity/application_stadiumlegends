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
  const two = (value: number) => String(value).padStart(2, "0");
  const [hours, minutes] = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60];
  return <span role="timer" className="countdown">{hours > 0 ? `${hours}:${two(minutes)}` : minutes}:{two(seconds % 60)}</span>;
}
