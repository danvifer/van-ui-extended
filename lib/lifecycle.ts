/**
 * Connect/disconnect notifications for elements built outside the document.
 *
 * VanJS has no unmount hook, and components here own resources that must be released when
 * they leave the page (ECharts instances, CodeMirror views, GridStack grids, global
 * listeners). Leaving is not the end, though: wizard steps, tabs and modals detach a
 * subtree and attach it again later. So a component frees its resources on disconnect and
 * rebuilds them on the next connect, instead of disposing for good.
 *
 * One MutationObserver serves every watched element, and only while there is one. The
 * registry holds elements through WeakRef and keeps the callbacks in a WeakMap keyed by the
 * element, so an instance that is dropped for good is still garbage-collected.
 */

export interface ConnectionCallbacks {
  readonly onConnect?: () => void;
  readonly onDisconnect?: () => void;
}

interface Watch extends ConnectionCallbacks {
  connected: boolean;
}

const watches = new WeakMap<Element, Watch>();
const watched = new Set<WeakRef<Element>>();
let observer: MutationObserver | null = null;

const run = (fn: (() => void) | undefined): void => {
  try {
    fn?.();
  } catch (err) {
    console.error("[van-ui-extended] lifecycle callback failed", err);
  }
};

const check = (): void => {
  for (const ref of watched) {
    const el = ref.deref();
    const w = el && watches.get(el);
    if (!el || !w) {
      watched.delete(ref);
      continue;
    }
    const now = el.isConnected;
    if (now === w.connected) continue;
    w.connected = now;
    run(now ? w.onConnect : w.onDisconnect);
  }
  if (watched.size === 0) {
    observer?.disconnect();
    observer = null;
  }
};

/**
 * Calls `onConnect` every time `el` enters the document (also right away, in a microtask,
 * if it is already there) and `onDisconnect` every time it leaves. Returns a function that
 * stops watching; watching an element again replaces its callbacks.
 */
export const watchConnection = (
  el: Element,
  callbacks: ConnectionCallbacks,
): (() => void) => {
  if (typeof MutationObserver === "undefined" || typeof document === "undefined") {
    return () => {};
  }
  if (!watches.has(el)) watched.add(new WeakRef(el));
  watches.set(el, { ...callbacks, connected: false });
  if (!observer) {
    observer = new MutationObserver(check);
    observer.observe(document.documentElement, { childList: true, subtree: true });
  }
  queueMicrotask(check);
  return () => {
    watches.delete(el);
  };
};
