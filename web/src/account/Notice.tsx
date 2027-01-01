import { useEffect, useRef, type ReactNode } from "react";
import { useTitle } from "../useTitle.ts";

/** Replaces a form once it is done. Takes the focus, so that screen readers announce it. */
export function Notice({ title, children }: { title: string; children: ReactNode }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useTitle(title);
  useEffect(() => heading.current?.focus(), []);
  return (
    <main className="account">
      <h1 ref={heading} tabIndex={-1}>{title}</h1>
      {children}
    </main>
  );
}
