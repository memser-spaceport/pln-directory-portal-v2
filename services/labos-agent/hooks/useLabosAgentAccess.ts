'use client';

import { useSyncExternalStore } from 'react';
import { useQuery } from '@tanstack/react-query';

import { useCurrentUserStore } from '@/services/auth/store';

import { LabosAgentQueryKeys } from '../constants';
import { isLabosAgentGateOn, isLabosAgentMock } from '../labos-agent.config';
import { getLabosAgentAccess } from '../labos-agent.access';

const subscribeStorage = (onChange: () => void) => {
  window.addEventListener('storage', onChange);
  return () => window.removeEventListener('storage', onChange);
};

const readGate = () => (!isLabosAgentGateOn() ? 'off' : isLabosAgentMock() ? 'on-mock' : 'on-live');

/**
 * Can this visitor see the agent? Three checks, all must pass:
 * 1. The local feature gate (on by default since D1, LAB-3344; `localStorage['labos-agent'] = 'off'` turns it off).
 * 2. A signed-in member. Signed-out visitors never see it.
 * 3. The backend pilot gate, `GET /v1/labos-agent/access` (the mock says yes).
 */
export function useLabosAgentAccess(): boolean {
  return useLabosAgentAccessState() === 'on';
}

/**
 * The same checks, with `unknown` while the answer is not in yet (LAB-3302): the gate is on, and the member store is
 * not hydrated or `GET /access` has not answered. `GlobalFeedback` shows neither the feedback button nor the corner
 * then, so the button does not flash before the corner. With the gate off, the answer is `off` at once.
 */
export type LabosAgentAccessState = 'unknown' | 'on' | 'off';

interface AccessStateOptions {
  /**
   * With no answer yet, the first failure is `off`, and a good retry can still turn it `on` (LAB-3783). For
   * `GlobalFeedback`, so the feedback button does not wait for the retries. A page must not use it: it would show its
   * version without the agent, or a 404, and then get a yes.
   */
  offAtFirstFailure?: boolean;
}

export function useLabosAgentAccessState({
  offAtFirstFailure = false,
}: AccessStateOptions = {}): LabosAgentAccessState {
  const { currentUser, isHydrated } = useCurrentUserStore();
  // The server snapshot is "off", so the server and the first client render agree (no agent).
  const snapshot = useSyncExternalStore(subscribeStorage, readGate, () => 'off');
  const gate = snapshot === 'off' ? null : { on: true, mock: snapshot === 'on-mock' };

  const signedIn = isHydrated && !!currentUser;
  const { data, failureCount, errorUpdateCount } = useQuery({
    queryKey: [LabosAgentQueryKeys.ACCESS, currentUser?.uid, gate?.mock],
    // The mock client always says yes.
    queryFn: () => (gate?.mock ? { enabled: true } : getLabosAgentAccess()),
    enabled: signedIn && !!gate?.on,
    staleTime: 5 * 60 * 1000,
    // One retry, not the default three (about 7 s): `/ai-search` shows nothing until the retries end.
    retry: 1,
    retryDelay: 1000,
  });

  if (!gate?.on) return 'off';
  if (!isHydrated) return 'unknown';
  if (!currentUser) return 'off';
  // A failed refetch keeps the last answer: one bad request must not take an open chat away (LAB-3783).
  // With no answer yet, it is "unknown" until the retries end. `errorUpdateCount`, not `isError`: a later refetch
  // clears `isError`, and "off" must not go back to "unknown" then.
  if (data === undefined) return errorUpdateCount > 0 || (offAtFirstFailure && failureCount > 0) ? 'off' : 'unknown';
  return data.enabled === true ? 'on' : 'off';
}
