'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

/** How long the copied or failed state stays on a copy control (LAB-3480). */
export const COPIED_MS = 2000;

export const COPY_FAILED_LABEL = 'Copy failed';

export type CopyState = 'idle' | 'copied' | 'failed';

/** Puts `text` on the clipboard. Resolves `false` when there is no clipboard or the browser refuses the write. */
export async function writeToClipboard(text: string): Promise<boolean> {
  try {
    const clipboard = globalThis.navigator?.clipboard;
    if (!clipboard?.writeText) return false;
    await clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/** The label for a copy control in `state`: its own label, its copied label, or "Copy failed". */
export function copyStateLabel(state: CopyState, label: string, copiedLabel = 'Copied'): string {
  if (state === 'copied') return copiedLabel;
  if (state === 'failed') return COPY_FAILED_LABEL;
  return label;
}

/**
 * The one copied state for every copy control (LAB-3480). `copy` sets `copied` or `failed` for 2 s and resolves it.
 * A new copy restarts the timer, the newest press wins, and the timer clears on unmount. Pass a `key` when one hook
 * serves more than one control; `stateOf(key)` gives each control its own state.
 */
export function useCopyToClipboard<K extends string = string>() {
  const [status, setStatus] = useState<{ state: CopyState; key: K | null }>({ state: 'idle', key: null });
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mounted = useRef(true);
  const latest = useRef(0);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  const copy = useCallback(async (text: string, key?: K): Promise<Exclude<CopyState, 'idle'>> => {
    const press = ++latest.current;
    const next = (await writeToClipboard(text)) ? 'copied' : 'failed';
    if (!mounted.current || press !== latest.current) return next;
    if (timer.current) clearTimeout(timer.current);
    setStatus({ state: next, key: key ?? null });
    timer.current = setTimeout(() => {
      timer.current = null;
      setStatus({ state: 'idle', key: null });
    }, COPIED_MS);
    return next;
  }, []);

  const stateOf = useCallback((key: K): CopyState => (status.key === key ? status.state : 'idle'), [status]);

  return { state: status.state, key: status.key, copy, stateOf };
}
