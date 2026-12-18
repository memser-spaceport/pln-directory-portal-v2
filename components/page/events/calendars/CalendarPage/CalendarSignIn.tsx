'use client';

import Link from 'next/link';

import { Button } from '@/components/common/Button';
import { useLoginRedirect } from '@/components/core/login/utils/loginRedirect';
import { ArrowBackIcon } from '@/components/icons';
import pageStyles from '@/components/page/events/all-events/AllEventsPage.module.scss';
import signIn from '@/components/page/events/my-submissions/MySubmissionsSignIn.module.scss';
import { EVENTS_LIST_PATH } from '@/utils/constants';

import header from '../CalendarHeader/CalendarHeader.module.scss';

/**
 * A members-only calendar for a signed-out visitor (LAB-3667): the API said "sign in first" and sent nothing else, so
 * the page has no name, description or events to show. "Sign in" opens the app's sign-in, which returns here.
 */
export function CalendarSignIn() {
  const goToLogin = useLoginRedirect();
  return (
    <div className={pageStyles.page}>
      <div className={pageStyles.container}>
        <Link href={EVENTS_LIST_PATH} className={header.back}>
          <ArrowBackIcon width={16} height={16} />
          All events
        </Link>
        <div className={signIn.root}>
          <p className={signIn.text}>Sign in to see this calendar.</p>
          <Button size="s" onClick={() => goToLogin()}>
            Sign in
          </Button>
        </div>
      </div>
    </div>
  );
}
