'use client';

import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import type { IMember } from '@/types/members.types';

import { useTeamAnalytics } from '@/analytics/teams.analytics';
import { toast } from '@/components/core/ToastContainer';
import { useCurrentUserStore } from '@/services/auth/store';
import { MembersQueryKeys } from '@/services/members/constants';
import { TeamAdminRequestError, type TeamAdminRequestRefusal } from '@/services/teams/team-admin-requests.service';
import { useMyTeamAdminRequest, useSendTeamAdminRequest } from '@/services/teams/hooks/useTeamAdminRequests';
import { hasTeamRight } from '@/utils/team/teamRights';
import { knowsPermissions } from '@/components/page/team-details/utils/viewerPermissions';

import { ACCESS_COPY } from './copy';
import { EditAccessModal } from './EditAccessModal';

interface EditAccess {
  /** Opens "You can't edit this team yet". Null when the viewer is not a member who can ask. */
  askToEdit: (() => void) | null;
  isRequested: boolean;
}

const EditAccessContext = createContext<EditAccess>({ askToEdit: null, isRequested: false });

export const useTeamEditAccess = () => useContext(EditAccessContext);

/**
 * The press of an edit control: the action for a viewer who may edit, the question for a member who may ask
 * (LAB-3817), and null when the control is not to be shown.
 */
export function useEditControl(canEdit: boolean, action: () => void): (() => void) | null {
  const { askToEdit } = useTeamEditAccess();
  return canEdit ? action : askToEdit;
}

/** The approvals with which the API lets a member ask. */
const APPROVED_STATUSES: readonly (string | undefined)[] = ['APPROVED', 'VERIFIED'];

/** The answers with which the member sees the edit controls. With any other the page is as it is for a visitor. */
const ASKABLE: readonly (TeamAdminRequestRefusal | null)[] = [null, 'ALREADY_ASKED', 'TOO_SOON'];

interface Props {
  teamUid: string;
  teamName: string;
  members: IMember[];
  children: ReactNode;
}

export function TeamEditAccessProvider({ teamUid, teamName, members, children }: Props) {
  const { currentUser } = useCurrentUserStore();
  const viewerUid = currentUser?.uid;
  const analytics = useTeamAnalytics();
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);

  /* `knowsPermissions`: the cookie copy of a Directory Admin may have no permissions yet, and they never ask. */
  const isOrdinaryMember =
    members.some((member) => member.id === viewerUid) &&
    knowsPermissions(currentUser) &&
    APPROVED_STATUSES.includes(currentUser?.rbac?.status) &&
    !hasTeamRight(currentUser, teamUid, 'editTeam');

  const { data, dataUpdatedAt, refetch } = useMyTeamAdminRequest(teamUid, viewerUid, isOrdinaryMember);
  const send = useSendTeamAdminRequest(teamUid, viewerUid);
  const mine = isOrdinaryMember ? data : null;
  const reason = mine?.reason;
  const canAsk = !!mine && ASKABLE.includes(mine.reason);
  /* The member got the role and this page does not know it yet. The controls stay, never none at all (LAB-3833). */
  const isRoleNew = reason === 'ALREADY_EDITS';

  /* An approval reaches the page through the user info. It is read again on a full load and on focus, but not on a
     move inside the app, so read it here when the API says that the role is there. Once per answer: it must not loop,
     and a role that was taken away can be given again. */
  const rightsReadFor = useRef<string | null>(null);
  useEffect(() => {
    const answer = `${teamUid}:${dataUpdatedAt}`;
    if (!isRoleNew || !viewerUid || rightsReadFor.current === answer) return;
    rightsReadFor.current = answer;
    queryClient.invalidateQueries({ queryKey: [MembersQueryKeys.GET_MEMBER, viewerUid] });
  }, [isRoleNew, viewerUid, teamUid, dataUpdatedAt, queryClient]);

  /* A click into a window that was visible all the time sends no `visibilitychange`, the only event the query client
     listens to. A read that already runs for the same return is not started twice. */
  useEffect(() => {
    if (!isOrdinaryMember) return;
    const onFocus = () => void refetch({ cancelRefetch: false });
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [isOrdinaryMember, refetch]);

  /* The shared Modal does not give the focus back. Its page behind is no longer inert when this runs: effects are
     cleaned up before any new one starts. */
  const isDialogOpen = isOpen && canAsk;
  const pressed = useRef<Element | null>(null);
  useEffect(() => {
    if (isDialogOpen || !pressed.current) return;
    if (pressed.current instanceof HTMLElement) pressed.current.focus({ preventScroll: true });
    pressed.current = null;
  }, [isDialogOpen]);

  const access = useMemo<EditAccess>(
    () => ({
      askToEdit: canAsk
        ? () => {
            pressed.current = document.activeElement;
            setIsOpen(true);
            /* The day may have passed since the page was loaded. */
            if (reason === 'TOO_SOON') refetch();
          }
        : isRoleNew
          ? () => {
              queryClient.invalidateQueries({ queryKey: [MembersQueryKeys.GET_MEMBER, viewerUid] });
              toast.info(ACCESS_COPY.reloadToEdit(teamName));
            }
          : null,
      isRequested: reason === 'ALREADY_ASKED',
    }),
    [canAsk, isRoleNew, reason, refetch, queryClient, viewerUid, teamName],
  );

  const onRequest = async () => {
    try {
      const sent = await send.mutateAsync();
      setIsOpen(false);
      analytics.onTeamAdminRequestSent({ teamUid });
      toast.success(ACCESS_COPY.sent(sent.reviewedBy));
    } catch (error) {
      const refusal = error instanceof TeamAdminRequestError ? error.reason : undefined;
      /* With these two the dialog itself changes and says why. */
      if (refusal === 'ALREADY_ASKED' || refusal === 'TOO_SOON') return;
      if (refusal === 'ALREADY_EDITS') toast.info(ACCESS_COPY.alreadyEdits(teamName));
      else toast.error((refusal && (error as Error).message) || ACCESS_COPY.sendFailed);
      if (refusal) setIsOpen(false);
    }
  };

  return (
    <EditAccessContext.Provider value={access}>
      {children}
      <EditAccessModal
        isOpen={isDialogOpen}
        onClose={() => setIsOpen(false)}
        teamName={teamName}
        mine={mine ?? null}
        members={members}
        isSending={send.isPending}
        onRequest={onRequest}
      />
    </EditAccessContext.Provider>
  );
}
