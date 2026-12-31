import { type ComponentType, createElement, useEffect, useState } from 'react';

const RETRY_MS = [1000, 3000, 8000];

export interface OnDemand<P extends object> {
  /** Starts the download early, for example when the pointer reaches the button. Safe to call often. */
  preload: () => void;
  /** Downloads the component once `needed` is true, and tells when `Component` can show it. */
  useReady: (needed: boolean) => boolean;
  /** The component itself. It renders nothing before it is ready. */
  Component: ComponentType<P>;
}

/**
 * A component that a page does not need for its first screen (LAB-3835). Unlike `next/dynamic`, a failed download does
 * not throw into the page: it is tried again for as long as the component is needed, so the press that asked for it
 * still counts.
 */
export function onDemand<P extends object>(load: () => Promise<ComponentType<P>>): OnDemand<P> {
  let loaded: ComponentType<P> | null = null;
  let pending: Promise<void> | null = null;

  const get = () => {
    pending ??= load().then(
      (component) => {
        loaded = component;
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

    useReady: (needed) => {
      const [ready, setReady] = useState(() => loaded !== null);

      useEffect(() => {
        if (!needed || ready) return;

        let active = true;
        let timer: ReturnType<typeof setTimeout>;
        const attempt = (failures: number) => {
          get().then(
            () => active && setReady(true),
            () => {
              if (active) timer = setTimeout(() => attempt(failures + 1), RETRY_MS[Math.min(failures, 2)]);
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

    Component: function OnDemandComponent(props: P) {
      return loaded && createElement(loaded, props);
    },
  };
}
