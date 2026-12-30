import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  decideTeamAdminRequest,
  getMyTeamAdminRequest,
  getOpenTeamAdminRequests,
  getTeamAdminRequest,
  sendTeamAdminRequest,
  type TeamAdminRequest,
  type TeamAdminRequestDecision,
} from '../team-admin-requests.service';
import { TeamsQueryKeys } from '../constants';

/* The answers differ per viewer, so the viewer is in every key. */
const mineKey = (teamUid: string, viewerUid?: string) =>
  [TeamsQueryKeys.GET_TEAM_ADMIN_REQUESTS, teamUid, viewerUid, 'mine'] as const;
const openKey = (teamUid: string, viewerUid?: string) =>
  [TeamsQueryKeys.GET_TEAM_ADMIN_REQUESTS, teamUid, viewerUid, 'open'] as const;
const oneKey = (teamUid: string, viewerUid?: string, requestUid?: string | null) =>
  [TeamsQueryKeys.GET_TEAM_ADMIN_REQUESTS, teamUid, viewerUid, 'one', requestUid] as const;

export const useMyTeamAdminRequest = (teamUid: string, viewerUid: string | undefined, enabled: boolean) =>
  useQuery({
    queryKey: mineKey(teamUid, viewerUid),
    queryFn: () => getMyTeamAdminRequest(teamUid),
    enabled: enabled && !!viewerUid,
  });

export const useOpenTeamAdminRequests = (teamUid: string, viewerUid: string | undefined, enabled: boolean) =>
  useQuery({
    queryKey: openKey(teamUid, viewerUid),
    queryFn: () => getOpenTeamAdminRequests(teamUid),
    enabled: enabled && !!viewerUid,
  });

export const useTeamAdminRequest = (teamUid: string, viewerUid: string | undefined, requestUid: string | null) =>
  useQuery({
    queryKey: oneKey(teamUid, viewerUid, requestUid),
    queryFn: () => getTeamAdminRequest(teamUid, requestUid!),
    enabled: !!requestUid && !!viewerUid,
  });

export function useSendTeamAdminRequest(teamUid: string, viewerUid: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => sendTeamAdminRequest(teamUid),
    /* A read that started before the press must not bring the old answer back. */
    onMutate: () => queryClient.cancelQueries({ queryKey: mineKey(teamUid, viewerUid) }),
    onSuccess: (mine) => queryClient.setQueryData(mineKey(teamUid, viewerUid), mine),
    /* A refusal means that the page is out of date. The dialog then says what is true now. */
    onError: () => queryClient.invalidateQueries({ queryKey: mineKey(teamUid, viewerUid) }),
  });
}

export function useDecideTeamAdminRequest(teamUid: string, viewerUid: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ requestUid, decision }: { requestUid: string; decision: TeamAdminRequestDecision }) =>
      decideTeamAdminRequest(teamUid, requestUid, decision),
    onMutate: () => queryClient.cancelQueries({ queryKey: openKey(teamUid, viewerUid) }),
    onSuccess: (_request, { requestUid }) =>
      queryClient.setQueryData<TeamAdminRequest[] | null>(openKey(teamUid, viewerUid), (open) =>
        open?.filter((request) => request.uid !== requestUid),
      ),
    /* Awaited, so the buttons stay off until the page knows what happened to the request. */
    onError: () =>
      queryClient.invalidateQueries({ queryKey: [TeamsQueryKeys.GET_TEAM_ADMIN_REQUESTS, teamUid, viewerUid] }),
  });
}
