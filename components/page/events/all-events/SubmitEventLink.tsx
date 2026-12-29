import clsx from 'clsx';

import btn from '@/components/common/Button/Button.module.scss';

import s from './AllEventsPage.module.scss';
import { PlusGlyph } from './icons';

/**
 * "Submit an event" (LAB-3576): the page's one primary act, so the DS filled primary Button, with Submit a Deal's bare
 * plus. Its classes sit on the link itself (a <button> inside an <a> is two controls). It lives in the sticky bars, so
 * it never scrolls away: the toolbar from 1024px, the Filters bar below it. It opens the submission portal in a new tab;
 * with events submitted in LabOS the bars have `SubmissionsMenu` instead (LAB-3823).
 */
export function SubmitEventLink({
  href,
  className,
  onClick,
}: {
  href: string;
  className?: string;
  onClick?: () => void;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className={clsx(btn.root, btn.small, btn.fill, btn.primary, s.btn, className)}
      onClick={onClick}
    >
      <PlusGlyph size={14} />
      Submit an event
    </a>
  );
}
