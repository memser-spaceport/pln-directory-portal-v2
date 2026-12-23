'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ReactNode, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/common/Button';
import {
  ActivationEmailsAction,
  ActivationEmailsResult,
  changeActivationEmails,
} from '@/services/members/activation-emails.service';
import s from './ActivationEmailsStop.module.scss';

type Phase = 'stopping' | 'done' | 'invalid' | 'failed';

interface State {
  phase: Phase;
  email: string;
  /** What the API last confirmed: false after a stop, true after a resume. */
  enabled: boolean;
  /** The action the failed view's "Try again" repeats. */
  lastAction: ActivationEmailsAction;
  /** A request is out; the button is disabled, so a second press sends nothing. */
  busy: boolean;
}

const INITIAL_STATE: State = { phase: 'stopping', email: '', enabled: false, lastAction: 'stop', busy: false };

function settle(state: State, action: ActivationEmailsAction, result: ActivationEmailsResult): State {
  if (!result.ok) {
    return { ...state, busy: false, lastAction: action, phase: result.reason };
  }
  return {
    ...state,
    busy: false,
    lastAction: action,
    phase: 'done',
    email: result.email,
    enabled: action === 'resume',
  };
}

/** What a stop landing calls and says: one per kind of email that has a stop link. */
export interface EmailsStopConfig {
  /** The public stop or resume by the link's token. */
  change: (action: ActivationEmailsAction, token: string) => Promise<ActivationEmailsResult>;
  /** "suggested-action emails": in "We stopped <name> to <email>." and "We’ll send <name> … again." */
  name: string;
  /** The sentence after "We stopped …": what still comes. */
  stillComes: string;
}

const ACTIVATION_EMAILS: EmailsStopConfig = {
  change: changeActivationEmails,
  name: 'suggested-action emails',
  stillComes: 'The weekly digest and other emails you chose still come as usual.',
};

/**
 * Landing page for "Stop these emails" in an activation email
 * (`/settings/email/stop?token=…`, LAB-3506). Works signed out: the token is the
 * credential. Loading the page is the click: it stops the emails with no
 * "Are you sure?" step, then offers an undo on the same page.
 */
export function ActivationEmailsStop() {
  return <EmailsStopLanding config={ACTIVATION_EMAILS} />;
}

/**
 * The stop landing for any email with a token link: the activation emails (LAB-3506) and the daily calendar update
 * email (LAB-3751). Only the API route and the words differ.
 */
export function EmailsStopLanding({ config }: { config: EmailsStopConfig }) {
  const { change, name, stillComes } = config;
  const token = useSearchParams().get('token');
  const [state, setState] = useState<State>(INITIAL_STATE);
  const { phase, email, enabled, lastAction, busy } = state;
  // Strict mode runs effects twice in dev; the stop goes out once per token.
  // No cleanup cancels the result: the second run must not drop the first's answer.
  const requestedTokenRef = useRef<string | null>(null);

  useEffect(() => {
    if (!token || requestedTokenRef.current === token) {
      return;
    }
    requestedTokenRef.current = token;

    change('stop', token).then((result) => setState((prev) => settle(prev, 'stop', result)));
  }, [token, change]);

  const run = (action: ActivationEmailsAction, currentToken: string) => {
    setState((prev) => ({ ...prev, busy: true }));
    change(action, currentToken).then((result) => setState((prev) => settle(prev, action, result)));
  };

  const manageLink = (
    <Link href="/settings/email" className={s.link}>
      Manage all email preferences
    </Link>
  );

  if (!token || phase === 'invalid') {
    return <Card title="This link doesn’t work anymore">{manageLink}</Card>;
  }

  if (phase === 'failed') {
    return (
      <Card title="Something went wrong">
        <Button className={s.button} disabled={busy} aria-busy={busy} onClick={() => run(lastAction, token)}>
          Try again
        </Button>
      </Card>
    );
  }

  if (phase === 'stopping') {
    return <Card title="Stopping these emails…" />;
  }

  const to = email ? ` to ${email}` : '';

  return (
    <Card
      title={enabled ? 'These emails are back on' : 'You won’t get these emails anymore'}
      text={enabled ? `We’ll send ${name}${to} again.` : `We stopped ${name}${to}. ${stillComes}`}
    >
      <Button
        className={s.button}
        disabled={busy}
        aria-busy={busy}
        onClick={() => run(enabled ? 'stop' : 'resume', token)}
      >
        {enabled ? 'Stop these emails' : 'Turn them back on'}
      </Button>
      {manageLink}
    </Card>
  );
}

function Card({ title, text, children }: { title: string; text?: string; children?: ReactNode }) {
  return (
    <div className={s.page}>
      <div className={s.card}>
        <div className={s.header}>
          <Link href="/" className={s.logo}>
            <img src="/images/email/email-logo-protocol-labs@2x.png" width={193} height={44} alt="Protocol Labs" />
          </Link>
        </div>
        <div className={s.body}>
          <span className={s.pill}>Email preferences</span>
          <h1 className={s.title}>{title}</h1>
          {text && <p className={s.text}>{text}</p>}
          {children}
        </div>
      </div>
    </div>
  );
}
