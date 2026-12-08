import clsx from 'clsx';

import btn from '@/components/common/Button/Button.module.scss';

import s from './AllEventsPage.module.scss';

/**
 * "Submit an event" (LAB-3576): the page's one primary act, so the DS filled primary Button, with Submit a Deal's bare
 * plus. Its classes sit on the link itself (a <button> inside an <a> is two controls). It lives in the sticky bars, so
 * it never scrolls away: the toolbar from 1024px, the Filters bar below it. With events submitted in LabOS it opens the
 * form in the same tab (`inApp`); otherwise the submission portal in a new tab.
 */
export function SubmitEventLink({
  href,
  inApp,
  className,
  onClick,
}: {
  href: string;
  inApp: boolean;
  className?: string;
  onClick?: () => void;
}) {
  return (
    <a
      href={href}
      {...(inApp ? {} : { target: '_blank', rel: 'noreferrer' })}
      className={clsx(btn.root, btn.small, btn.fill, btn.primary, s.btn, className)}
      onClick={onClick}
    >
      <svg width="14" height="14" viewBox="0 0 18 18" fill="none" aria-hidden>
        <path d="M9 3.75V14.25" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M3.75 9H14.25" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
      Submit an event
    </a>
  );
}
