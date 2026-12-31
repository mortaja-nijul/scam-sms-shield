import "@testing-library/jest-dom/vitest";

import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

afterEach(() => cleanup());

// jsdom lacks these browser APIs that Radix and the scanner use.
if (!("ResizeObserver" in globalThis)) {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
}
Element.prototype.scrollIntoView ??= function scrollIntoView() {};
Element.prototype.hasPointerCapture ??= () => false;

// The language rule from globals.css, so hidden translations stay out of
// accessible names and queries, as they do in a browser.
const languageRule = document.createElement("style");
languageRule.textContent =
  'html:not([data-lang="bn"]) [data-l="bn"], html[data-lang="bn"] [data-l="en"] { display: none !important; }';
document.head.appendChild(languageRule);
afterEach(() => {
  delete document.documentElement.dataset.lang;
  localStorage.removeItem("sss-lang");
});
