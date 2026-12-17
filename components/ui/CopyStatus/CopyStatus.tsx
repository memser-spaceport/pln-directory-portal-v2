import type { CopyState } from '@/hooks/useCopyToClipboard';

import s from './CopyStatus.module.scss';

/** A hidden polite live region for a copy control (LAB-3480). Tests find it by `[data-copy-status]`. */
export function CopyStatus({ state, label }: { state: CopyState; label: string }) {
  return (
    <span className={s.srOnly} aria-live="polite" aria-atomic="true" data-copy-status="">
      {state === 'idle' ? '' : label}
    </span>
  );
}
