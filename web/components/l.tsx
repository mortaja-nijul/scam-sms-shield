import type { ReactNode } from "react";

// Renders a piece of text in English and Bangla. CSS in globals.css shows the
// one that matches <html data-lang>, so this works in server and client
// components alike, with no flash on first paint.
export function L({ en, bn }: { en: ReactNode; bn: ReactNode }) {
  return (
    <>
      <span data-l="en">{en}</span>
      <span data-l="bn" lang="bn">
        {bn}
      </span>
    </>
  );
}
