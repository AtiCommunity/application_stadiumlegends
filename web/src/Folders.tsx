/** Parts of a screen behind folder tabs. All of them stay in the page: the styles show the open one. */
interface FoldersProps<Name extends string> {
  label: string;
  current: Name;
  /** `narrow`: only there when the window has no room for that part next to the first one. */
  folders: [name: Name, text: string, narrow?: "narrow"][];
  onOpen(name: Name): void;
}

export function Folders<Name extends string>({ label, current, folders, onOpen }: FoldersProps<Name>) {
  return (
    <div className="folders" role="group" aria-label={label}>
      {folders.map(([name, text, narrow]) => (
        <button key={name} type="button" className={narrow} aria-pressed={name === current} onClick={() => onOpen(name)}>{text}</button>
      ))}
    </div>
  );
}
