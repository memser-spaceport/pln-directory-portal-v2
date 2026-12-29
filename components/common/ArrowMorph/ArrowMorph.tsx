import clsx from 'clsx';

import s from './ArrowMorph.module.scss';

/**
 * LAB-3481: the static chevron (›) after the label of a link that leaves the page. It is the same at rest, on hover and
 * on keyboard focus, with no animation. Put `arrowMorphHost` on the link: it removes
 * the link's hover underline. Use it only on links that navigate to another page, never on a button that opens
 * something on the same page. The names stay from the earlier morph, so the callers do not change.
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
      <path d="M5.5 4.5 9 8l-3.5 3.5" />
    </svg>
  );
}

/** The class for the link that holds an `ArrowMorph`. */
export const arrowMorphHost = s.host;
