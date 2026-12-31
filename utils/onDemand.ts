import { type ComponentType, createElement, useEffect, useRef, useState, useSyncExternalStore } from 'react';

/** The waits before the second and the third try. After the third failure the file is taken as gone. */
const RETRY_MS = [1000, 3000];

/** For a dialog that a person asked for. A tab from before a release can ask for a file that is not there any more. */
export const DID_NOT_LOAD_MESSAGE = 'This did not load. Refresh the page to try again.';

export interface OnDemand<P extends object> {
  /** Starts the download early, for example when the pointer reaches the button. Safe to call often. */
  preload: () => void;
  /**
   * Downloads the component once `needed` is true, and tells when `Component` can show it. `onGiveUp` runs after the
   * third failed try. Set `needed` to false there, so that the next press starts again.
   */
  useReady: (needed: boolean, onGiveUp?: () => void) => boolean;
  /** Only watches: tells when the download has ended, and never starts one. */
  useLoaded: () => boolean;
  /** The component itself. It renders nothing before it is ready. */
  Component: ComponentType<P>;
}

/**
 * A component that a page does not need for its first screen (LAB-3835). Unlike `next/dynamic`, a failed download does
 * not throw into the page: it is tried two more times, so the press that asked for it still counts.
 */
export function onDemand<P extends object>(load: () => Promise<ComponentType<P>>): OnDemand<P> {
  let loaded: ComponentType<P> | null = null;
  let pending: Promise<void> | null = null;
  const watchers = new Set<() => void>();
  const watch = (watcher: () => void) => {
    watchers.add(watcher);
    return () => void watchers.delete(watcher);
  };

  const get = () => {
    pending ??= load().then(
      (component) => {
        loaded = component;
        watchers.forEach((watcher) => watcher());
      },
      (error) => {
        pending = null;
        throw error;
      },
    );
    return pending;
  };

  return {
    preload: () => void get().catch(() => undefined),

    useReady: (needed, onGiveUp) => {
      const [ready, setReady] = useState(() => loaded !== null);
      const onGiveUpRef = useRef(onGiveUp);
      useEffect(() => {
        onGiveUpRef.current = onGiveUp;
      });

      useEffect(() => {
        if (!needed || ready) return;

        let active = true;
        let timer: ReturnType<typeof setTimeout>;
        const attempt = (failures: number) => {
          get().then(
            () => active && setReady(true),
            () => {
              if (!active) return;
              if (failures < RETRY_MS.length) timer = setTimeout(() => attempt(failures + 1), RETRY_MS[failures]);
              else onGiveUpRef.current?.();
            },
          );
        };
        attempt(0);

        return () => {
          active = false;
          clearTimeout(timer);
        };
      }, [needed, ready]);

      return ready;
    },

    useLoaded: () =>
      useSyncExternalStore(
        watch,
        () => loaded !== null,
        () => false,
      ),

    Component: function OnDemandComponent(props: P) {
      return loaded && createElement(loaded, props);
    },
  };
}
