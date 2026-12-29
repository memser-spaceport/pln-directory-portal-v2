'use client';

import type { ReactNode } from 'react';

import { TextSwap } from '@/components/common/TextSwap';
import { CopyStatus } from '@/components/ui/CopyStatus';
import { COPY_FAILED_LABEL, copyStateLabel, useCopyToClipboard } from '@/hooks/useCopyToClipboard';

import s from './CopyButton.module.scss';

interface Props {
  text: string;
  /** Visible text. Leave it out for an icon-only button. */
  label?: string;
  /** Visible text after a copy: "Copied" or "<Thing> copied", never with "!". */
  copiedLabel?: string;
  /** Default: the copy icon, which swaps to a tick. `null`: text only, and no tick appears. */
  icon?: ReactNode | null;
  className?: string;
  /** Runs after the clipboard took the text. It does not run on a refused copy. */
  onCopy?: () => void;
}

const CopyIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
    <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
  </svg>
);

const CheckIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

/** The order of the label swap: copied and failed come after the label, so they slide up, and the label slides back down. */
const SWAP_INDEX = { idle: 0, copied: 1, failed: 2 } as const;

/**
 * The shared copy control (LAB-3480): the button itself shows the copied or failed state for 2 s. With a label, the
 * label, the copied label and "Copy failed" share one cell (`TextSwap`, LAB-3481), so the button keeps its width.
 */
export function CopyButton({ text, label, copiedLabel = 'Copied', icon, className, onCopy }: Props) {
  const { state, copy } = useCopyToClipboard();
  const shownIcon = icon === undefined ? <CopyIcon /> : icon;
  const name = copyStateLabel(state, label ?? 'Copy', copiedLabel);

  const handleClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!text) return;
    if ((await copy(text)) === 'copied') onCopy?.();
  };

  return (
    <>
      <button
        type="button"
        className={`${s.btn} ${state === 'copied' ? s.copied : ''} ${className ?? ''}`}
        onClick={handleClick}
        title={label ? undefined : name}
        aria-label={label ? undefined : name}
        disabled={!text}
      >
        {shownIcon !== null && (state === 'copied' ? <CheckIcon /> : shownIcon)}
        {label && <TextSwap labels={[label, copiedLabel, COPY_FAILED_LABEL]} active={SWAP_INDEX[state]} />}
      </button>
      <CopyStatus state={state} label={name} />
    </>
  );
}
