import { useEffect, useState } from "react";

/** Time left until `end`, on the server's clock, as a text that changes every second. */
export function useTimeLeft(end: string, ahead: number): string {
  const [, tick] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => tick((count) => count + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  const seconds = Math.max(0, Math.ceil((Date.parse(end) - ahead - Date.now()) / 1000));
  const two = (value: number) => String(value).padStart(2, "0");
  const [hours, minutes] = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60];
  return `${hours > 0 ? `${hours}:${two(minutes)}` : minutes}:${two(seconds % 60)}`;
}

/** Not announced: a screen reader reads it on demand. */
export function Countdown({ end, ahead }: { end: string; ahead: number }) {
  return <span role="timer" className="countdown">{useTimeLeft(end, ahead)}</span>;
}
