'use client';

import { Button } from '@/components/common/Button';
import { useLoginRedirect } from '@/components/core/login/utils/loginRedirect';

import s from './SignInPanel.module.scss';

interface Props {
  isLoggedIn: boolean;
  /** Where a signed-in visitor goes on: the validated backlink, or the home page. */
  continueTo: string;
  /** The host of the app that asked for the sign-in, when the backlink names an allowed one. */
  appHost: string | null;
}

/**
 * What stays on `/sign-in` behind the sign-in dialog, and after the visitor closes it: a way to open it again. A
 * visitor who is already signed in is not sent on by the server, because a session the API rejects would bounce
 * between this page and `/sign-in/authorize`; they get a Continue link instead.
 */
export function SignInPanel({ isLoggedIn, continueTo, appHost }: Props) {
  const goToLogin = useLoginRedirect();

  return (
    <div className={s.root}>
      <section className={s.card} aria-labelledby="sign-in-title">
        <img className={s.logo} src="/icons/app-logo.svg" alt="" width={123} height={28} />
        <h1 id="sign-in-title" className={s.title}>
          {isLoggedIn ? 'You are signed in to LabOS' : 'Sign in to LabOS'}
        </h1>
        {appHost && (
          <p className={s.text}>
            to continue to <strong className={s.host}>{appHost}</strong>
          </p>
        )}
        {isLoggedIn ? (
          <a className={s.continue} href={continueTo}>
            Continue
          </a>
        ) : (
          <Button size="l" className={s.action} onClick={() => goToLogin()}>
            Sign in
          </Button>
        )}
      </section>
    </div>
  );
}
