/** Counts events per key over a fixed window. In memory: a restart forgets everything, which is fine for a limit. */
export function createCounter({ max, windowMs, now }: { max: number; windowMs: number; now(): Date }) {
  // A window never grows older than the ones added after it: the oldest ones are first.
  const windows = new Map<string, { count: number; end: number }>();

  const clean = () => {
    for (const [key, { end }] of windows) {
      if (end > now().getTime()) break;
      windows.delete(key);
    }
  };

  return {
    isFull(key: string): boolean {
      clean();
      return (windows.get(key)?.count ?? 0) >= max;
    },
    add(key: string): void {
      clean();
      const window = windows.get(key);
      if (window) window.count++;
      else windows.set(key, { count: 1, end: now().getTime() + windowMs });
    },
    forget(key: string): void {
      windows.delete(key);
    },
    size: () => windows.size,
  };
}
