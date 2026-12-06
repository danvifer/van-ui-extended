import { watchConnection } from "../lifecycle.js";

/**
 * Single module-level `document` click listener delegates to every live
 * `xTable` instance. Each instance registers its own "close all popovers"
 * callback; the delegate invokes them when the click target is not inside
 * the instance's wrapper element.
 *
 * A handler is registered only while its wrapper is in the document, so a table that is
 * dropped holds nothing here and one that is re-attached closes its popovers again.
 */

type OutsideClickHandler = (target: EventTarget | null) => void;

const handlers = new Set<OutsideClickHandler>();
let installed = false;

const installListener = (): void => {
  if (installed) return;
  if (typeof document === "undefined") return;
  document.addEventListener("click", (e: MouseEvent) => {
    for (const fn of handlers) fn(e.target);
  });
  installed = true;
};

/**
 * Register an "outside click" closer for the supplied wrapper element.
 * Calls `onOutside` when the click target is outside the wrapper.
 */
export const registerOutsideClick = (
  wrapper: Element,
  onOutside: () => void,
): void => {
  const handler: OutsideClickHandler = (target) => {
    if (target instanceof Node && wrapper.contains(target)) return;
    onOutside();
  };
  installListener();
  watchConnection(wrapper, {
    onConnect: () => handlers.add(handler),
    onDisconnect: () => handlers.delete(handler),
  });
};
