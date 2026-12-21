'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

import { Button } from '@/components/common/Button/Button';
import { useAiAppsAnalytics } from '@/analytics/ai-apps.analytics';
import { useCurrentUserStore } from '@/services/auth/store';
import {
  approveConnectSession,
  ConnectSession,
  ConnectStatus,
  fetchConnectSession,
} from '@/services/ai-apps/ai-apps.service';

import s from './AiAppsConnectPage.module.scss';

type View = 'loading' | 'signedOut' | 'invalid' | 'pending' | ConnectStatus | 'error';

export function AiAppsConnectPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const sessionId = searchParams.get('session') ?? '';
  const analytics = useAiAppsAnalytics();

  const { currentUser, isHydrated } = useCurrentUserStore();
  const [session, setSession] = useState<ConnectSession | null>(null);
  const [view, setView] = useState<View>(() => (sessionId ? 'loading' : 'invalid'));
  const [isApproving, setIsApproving] = useState(false);
  const [enteredCode, setEnteredCode] = useState('');
  const [codeError, setCodeError] = useState<string | null>(null);
  const trackedViewRef = useRef<string | null>(null);

  // Only `?session=` changed (client-side navigation keeps this component mounted): drop the old
  // session's state during render, so neither the old view/userCode nor the analytics effect (keyed
  // on `${sessionId}:${view}`) ever sees the previous session's result paired with the new ID.
  const [loadedSessionId, setLoadedSessionId] = useState(sessionId);
  if (loadedSessionId !== sessionId) {
    setLoadedSessionId(sessionId);
    setSession(null);
    setView(sessionId ? 'loading' : 'invalid');
    setIsApproving(false);
    setEnteredCode('');
    setCodeError(null);
  }
  const currentSessionIdRef = useRef(sessionId);
  useEffect(() => {
    currentSessionIdRef.current = sessionId;
  }, [sessionId]);

  useEffect(() => {
    if (!sessionId) {
      return;
    }
    let active = true;
    fetchConnectSession(sessionId).then((result) => {
      if (!active) return;
      if (!result) {
        setView('invalid');
        return;
      }
      setSession(result);
      if (result.status === 'pending') {
        setView(isHydrated && !currentUser ? 'signedOut' : 'pending');
      } else {
        setView(result.status);
      }
    });
    return () => {
      active = false;
    };
  }, [sessionId, currentUser, isHydrated]);

  useEffect(() => {
    if (!sessionId || view === 'loading') return;
    const key = `${sessionId}:${view}`;
    if (trackedViewRef.current === key) return;
    trackedViewRef.current = key;
    analytics.onConnectPageViewed({ sessionId, view, clientName: session?.clientName });
    if (view === 'denied') analytics.onConnectDenied({ sessionId });
    if (view === 'expired') analytics.onConnectExpired({ sessionId });
    if (view === 'approved') analytics.onConnectApproved({ sessionId, clientName: session?.clientName });
  }, [view, sessionId, session?.clientName, analytics]);

  const onSignIn = useCallback(() => {
    analytics.onConnectSignInClicked({ sessionId, clientName: session?.clientName });
    router.push(`${window.location.pathname}${window.location.search}#login`, { scroll: false });
  }, [router, analytics, sessionId, session?.clientName]);

  const onApprove = useCallback(async () => {
    const trimmedCode = enteredCode.trim();
    if (!trimmedCode) {
      setCodeError('Enter the confirmation code shown by your agent.');
      return;
    }
    setIsApproving(true);
    setCodeError(null);
    const result = await approveConnectSession(sessionId, trimmedCode);
    // The URL moved to another session while this approval was in flight: its result is not this page's.
    if (currentSessionIdRef.current !== sessionId) return;
    setIsApproving(false);
    if (result?.status === 'invalidCode') {
      setCodeError(result.message);
      return;
    }
    const nextView = result?.status ?? 'error';
    setView(nextView);
    if (nextView === 'approved') {
      analytics.onConnectApproved({ sessionId, clientName: session?.clientName });
    } else if (nextView === 'denied') {
      analytics.onConnectDenied({ sessionId });
    } else if (nextView === 'error') {
      analytics.onConnectError({ sessionId });
    }
  }, [enteredCode, sessionId, session?.clientName, analytics]);

  const client = session?.clientName;

  return (
    <div className={s.page}>
      <div className={s.card}>
        <h1 className={s.title}>Connect your AI agent</h1>

        {view === 'loading' && <p className={s.body}>Loading…</p>}

        {view === 'invalid' && (
          <p className={s.body}>
            This connect link is invalid or has expired. Ask your agent to start a new deploy and open the fresh link.
          </p>
        )}

        {view === 'signedOut' && (
          <>
            <p className={s.body}>
              Sign in to LabOS to authorize {client ? <strong>{client}</strong> : 'your agent'} to deploy AI Apps on
              your behalf.
            </p>
            <Button size="m" onClick={onSignIn}>
              Sign in to continue
            </Button>
          </>
        )}

        {view === 'pending' && (
          <>
            <p className={s.body}>
              {client ? <strong>{client}</strong> : 'Your agent'} is requesting permission to deploy AI Apps on your
              behalf. This grants a deploy credential that expires in about an hour.
            </p>
            <form
              className={s.codeField}
              onSubmit={(e) => {
                e.preventDefault();
                if (!isApproving && enteredCode.trim()) {
                  void onApprove();
                }
              }}
            >
              <label htmlFor="ai-apps-connect-code" className={s.codeLabel}>
                Enter the confirmation code shown by your agent
              </label>
              <input
                id="ai-apps-connect-code"
                type="text"
                className={s.codeInput}
                value={enteredCode}
                onChange={(e) => {
                  setEnteredCode(e.target.value);
                  if (codeError) setCodeError(null);
                }}
                placeholder="ABCD-EFGH"
                maxLength={20}
                autoComplete="off"
                spellCheck={false}
                disabled={isApproving}
              />
              {codeError && (
                <p role="alert" className={s.codeError}>
                  {codeError}
                </p>
              )}
              <div className={s.actions}>
                <Button type="submit" size="m" disabled={isApproving || !enteredCode.trim()}>
                  {isApproving ? 'Approving…' : 'Approve'}
                </Button>
              </div>
            </form>
          </>
        )}

        {view === 'approved' && (
          <p className={s.body}>
            <span className={s.success}>✓ Connected.</span> You can return to your agent — it now has a short-lived
            credential to deploy your app.
          </p>
        )}

        {view === 'denied' && (
          <p className={s.body}>
            <span className={s.error}>You don’t have access.</span> Deploying AI Apps requires the{' '}
            <code>ai_apps.write</code> permission. Ask a PL Infra admin for access, then try again.
          </p>
        )}

        {view === 'expired' && (
          <p className={s.body}>
            This connect link has expired. Ask your agent to start a new deploy and open the fresh link.
          </p>
        )}

        {view === 'error' && <p className={s.body}>Something went wrong approving this session. Please try again.</p>}
      </div>
    </div>
  );
}
