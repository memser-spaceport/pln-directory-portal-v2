import clsx from 'clsx';

import s from './ArrowMorph.module.scss';

/**
 * LAB-3481: the chevron after the label of a link that leaves the page. At rest it is a ›. When its host has hover or
 * keyboard focus, the shaft draws in from the right and the head moves 3px right, so it becomes a → (190ms). Put
 * `arrowMorphHost` on the link: it starts the morph and removes the link's hover underline. Use it only on links that
 * navigate to another page, never on a button that opens something on the same page.
 */
export function ArrowMorph({ className }: { className?: string }) {
  return (
    <svg
      className={clsx(s.root, className)}
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      focusable="false"
      data-arrow-morph=""
    >
      <path className={s.shaft} d="M3 8h9" />
      <path className={s.head} d="M8.5 4.5 12 8l-3.5 3.5" />
    </svg>
  );
}

/** The class for the link that holds an `ArrowMorph`. */
export const arrowMorphHost = s.host;
