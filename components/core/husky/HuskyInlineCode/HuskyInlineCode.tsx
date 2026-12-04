import type { ReactNode } from 'react';
import clsx from 'clsx';

import s from './HuskyInlineCode.module.scss';

interface Props {
  className?: string;
  children?: ReactNode;
}

/**
 * Inline code in an answer (`` `pandeyanujk` ``): a short monospace run inside the sentence (LAB-3476). A fenced block
 * renders as `HuskyFencedCode` instead (the `pre` override), so a handle never becomes a full "bash" code block.
 */
export function HuskyInlineCode({ className, children }: Props) {
  return <code className={clsx(s.root, className)}>{children}</code>;
}
