import { useSwipe } from "./useSwipe.ts";

/** Parts of a screen behind folder tabs. All of them stay in the page: the styles show the open one. */
interface FoldersProps<Name extends string> {
  label: string;
  current: Name;
  /** `narrow`: only there when the window has no room for that part next to the first one. */
  folders: (readonly [name: Name, text: string, narrow?: "narrow"])[];
  onOpen(name: Name): void;
  /** The part where something happened. */
  news?: Name | undefined;
}

export function Folders<Name extends string>({ label, current, folders, onOpen, news }: FoldersProps<Name>) {
  const { row } = useSwipe<HTMLDivElement>(current);
  return (
    <div ref={row} className="folders" role="group" aria-label={label}>
      {folders.map(([name, text, narrow]) => (
        <button key={name} type="button" className={[narrow, name === news && "news"].filter(Boolean).join(" ") || undefined} aria-pressed={name === current} onClick={() => onOpen(name)}>{text}</button>
      ))}
    </div>
  );
}
