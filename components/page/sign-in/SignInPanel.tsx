'use client';

import { FormEvent, useEffect, useState } from 'react';

import { Button } from '@/components/common/Button';
import { useLoginRedirect } from '@/components/core/login/utils/loginRedirect';
import { PRIVACY_URL, TERMS_OF_SERVICE_URL } from '@/components/page/sign-up/components/SignupWizard/constants';

import { partnerSignUp } from './partnerSignUp';
import s from './SignInPanel.module.scss';

interface Props {
  isLoggedIn: boolean;
  /** Where a signed-in visitor goes on: the validated backlink, or the home page. */
  continueTo: string;
  /** The backlink as it came in; the sign-up route reads the partner from it. */
  backlink: string;
  /** The host of the app that asked for the sign-in, when the backlink names an allowed one. */
  appHost: string | null;
  /** A partner app: a reader with no account can create one here and go back to the app. */
  canSignUp: boolean;
}

const ERRORS: Record<string, string> = {
  email_taken: 'This email already has an account. Sign in with it instead.',
  invalid_request: 'Check your name and email, then try again.',
};
const DEFAULT_ERROR = 'Something went wrong. Please try again.';

/**
 * What stays on `/sign-in` behind the sign-in dialog, and after the visitor closes it: a way to open it again. A
 * visitor who is already signed in is not sent on by the server, because a session the API rejects would bounce
 * between this page and `/sign-in/authorize`; they get a Continue link instead.
 *
 * For a partner app it also holds the sign-up: a reader whose email has no account fills in a name, the account is
 * created, and the sign-in dialog opens again so they sign in and return to the app.
 */
export function SignInPanel({ isLoggedIn, continueTo, backlink, appHost, canSignUp }: Props) {
  const goToLogin = useLoginRedirect();
  const [view, setView] = useState<'sign-in' | 'sign-up' | 'created'>('sign-in');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [agreed, setAgreed] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!canSignUp || isLoggedIn) return;
    return partnerSignUp.register((tried) => {
      if (tried) setEmail(tried);
      setError('');
      setView('sign-up');
    });
  }, [canSignUp, isLoggedIn]);

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError('');
    try {
      const res = await fetch('/sign-in/sign-up', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, agreed, backlink }),
      });
      if (res.ok) {
        // The account exists now; the reader still has to prove the email, so the sign-in dialog opens again.
        setView('created');
        goToLogin();
      } else {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        setError(ERRORS[body.error ?? ''] ?? DEFAULT_ERROR);
      }
    } catch {
      setError(DEFAULT_ERROR);
    } finally {
      setSubmitting(false);
    }
  };

  const destination = appHost && (
    <p className={s.text}>
      to continue to <strong className={s.host}>{appHost}</strong>
    </p>
  );

  let content;
  if (isLoggedIn) {
    content = (
      <>
        <h1 id="sign-in-title" className={s.title}>
          You are signed in to LabOS
        </h1>
        {destination}
        <a className={s.continue} href={continueTo}>
          Continue
        </a>
      </>
    );
  } else if (view === 'sign-up') {
    content = (
      <>
        <h1 id="sign-in-title" className={s.title}>
          Create your LabOS account
        </h1>
        {destination}
        <form className={s.form} onSubmit={onSubmit} noValidate>
          <label className={s.field}>
            <span className={s.label}>Name</span>
            <input
              className={s.input}
              value={name}
              onChange={(event) => setName(event.target.value)}
              autoComplete="name"
              maxLength={100}
              required
              autoFocus
            />
          </label>
          <label className={s.field}>
            <span className={s.label}>Email</span>
            <input
              className={s.input}
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              maxLength={254}
              required
            />
          </label>
          <label className={s.consent}>
            <input type="checkbox" checked={agreed} onChange={(event) => setAgreed(event.target.checked)} />
            <span>
              I agree to Protocol Labs{' '}
              <a href={TERMS_OF_SERVICE_URL} target="_blank" rel="noreferrer">
                Terms of Service
              </a>{' '}
              and{' '}
              <a href={PRIVACY_URL} target="_blank" rel="noreferrer">
                Privacy Policy
              </a>
            </span>
          </label>
          {error && (
            <p className={s.error} role="alert">
              {error}
            </p>
          )}
          <Button
            type="submit"
            size="l"
            className={s.action}
            disabled={submitting || !agreed || !name.trim() || !email.trim()}
          >
            {submitting ? 'Creating…' : 'Create account'}
          </Button>
        </form>
        <Button style="link" className={s.switch} onClick={() => setView('sign-in')}>
          I already have an account
        </Button>
      </>
    );
  } else {
    content = (
      <>
        <h1 id="sign-in-title" className={s.title}>
          {view === 'created' ? 'Your account is ready' : 'Sign in to LabOS'}
        </h1>
        {view === 'created' ? <p className={s.text}>Sign in with {email} to continue.</p> : destination}
        <Button size="l" className={s.action} onClick={() => goToLogin()}>
          Sign in
        </Button>
        {canSignUp && view === 'sign-in' && (
          <Button style="link" className={s.switch} onClick={() => setView('sign-up')}>
            New here? Create an account
          </Button>
        )}
      </>
    );
  }

  return (
    <div className={s.root}>
      <section className={s.card} aria-labelledby="sign-in-title">
        <img className={s.logo} src="/icons/app-logo.svg" alt="" width={123} height={28} />
        {content}
      </section>
    </div>
  );
}
