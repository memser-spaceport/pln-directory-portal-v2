'use client';

import { useEffect, useRef } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

import { toast } from '@/components/core/ToastContainer';
import { useLoginRedirect } from '@/components/core/login/utils';
import type { IUserInfo } from '@/types/shared.types';

import { useSubmitRoleStore, type FixedSubmissionTeam } from '../job-submission-store';
import { useCanSubmitRole } from './useJobSubmissions';

export const SUBMIT_JOB_PARAM = 'submit';
export const SUBMIT_JOB_OPEN = 'open';

const pathWithoutSubmit = (pathname: string, search: string) => {
  const params = new URLSearchParams(search);
  params.delete(SUBMIT_JOB_PARAM);
  params.delete('teamName');
  const qs = params.toString();
  return qs ? `${pathname}?${qs}` : pathname;
};

const pathWithSubmit = (pathname: string, search: string) => {
  const params = new URLSearchParams(search);
  params.set(SUBMIT_JOB_PARAM, SUBMIT_JOB_OPEN);
  params.delete('teamName');
  return `${pathname}?${params.toString()}`;
};

interface UseSubmitJobLinkArgs {
  isLoggedIn: boolean;
  user: IUserInfo | null | undefined;
  /**
   * Set on a team page. `?submit=open` opens this team and stays here.
   * Absent on the Job Board: `?submit=open` is the general form, and `?submit=<teamUid>` still opens that team on the board.
   */
  fixedTeam?: FixedSubmissionTeam | null;
}

/**
 * The form's address. Opening writes `?submit=open`. Closing removes it.
 * A signed-out visit goes to sign-in and comes back to the same link.
 */
export function useSubmitJobLink({ isLoggedIn, user, fixedTeam = null }: UseSubmitJobLinkArgs) {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const goToLogin = useLoginRedirect();
  const openCreate = useSubmitRoleStore((state) => state.actions.openCreate);
  const open = useSubmitRoleStore((state) => state.open);
  const submit = searchParams.get(SUBMIT_JOB_PARAM);
  const teamUid = fixedTeam?.uid ?? (submit && submit !== SUBMIT_JOB_OPEN ? submit : undefined);
  const { canSubmit, teamsReady } = useCanSubmitRole(user, isLoggedIn, teamUid);
  const loginSent = useRef(false);
  const denied = useRef(false);
  const wasOpen = useRef(false);
  const skipUntilClear = useRef(false);

  const requested = Boolean(fixedTeam) ? submit === SUBMIT_JOB_OPEN : Boolean(submit);

  useEffect(() => {
    if (wasOpen.current && !open && searchParams.get(SUBMIT_JOB_PARAM)) {
      skipUntilClear.current = true;
      router.replace(pathWithoutSubmit(pathname, searchParams.toString()), { scroll: false });
    }
    wasOpen.current = open;
  }, [open, pathname, router, searchParams]);

  useEffect(() => {
    if (!searchParams.get(SUBMIT_JOB_PARAM)) {
      skipUntilClear.current = false;
      denied.current = false;
      return;
    }
    if (!requested || !submit || skipUntilClear.current) return;
    if (!isLoggedIn) {
      if (!loginSent.current) {
        loginSent.current = true;
        goToLogin();
      }
      return;
    }
    if (!user || teamsReady === false) return;
    if (!canSubmit) {
      if (!denied.current) {
        denied.current = true;
        toast.error('You cannot submit a job.');
        router.replace(pathWithoutSubmit(pathname, searchParams.toString()), { scroll: false });
      }
      return;
    }
    if (useSubmitRoleStore.getState().open) return;
    if (fixedTeam) {
      openCreate(fixedTeam);
      return;
    }
    if (submit === SUBMIT_JOB_OPEN) {
      openCreate(null);
      return;
    }
    openCreate({ uid: submit, name: searchParams.get('teamName') || 'Selected team' });
  }, [
    requested,
    submit,
    isLoggedIn,
    user,
    fixedTeam,
    canSubmit,
    teamsReady,
    openCreate,
    goToLogin,
    router,
    pathname,
    searchParams,
  ]);

  const openSubmit = () => {
    router.replace(pathWithSubmit(pathname, searchParams.toString()), { scroll: false });
    openCreate(fixedTeam);
  };

  return { openSubmit };
}
