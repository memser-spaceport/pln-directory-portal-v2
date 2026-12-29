'use client';

import Image from 'next/image';
import { useMemo, useState } from 'react';

import type { ITeam } from '@/types/teams.types';
import type { IUserInfo } from '@/types/shared.types';

import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { EditButton } from '@/components/common/profile/EditButton';
import { DetailsSection, DetailsSectionHeader, HeaderActionBtn } from '@/components/common/profile/DetailsSection';
import { TeamFocusAreasView } from '@/components/page/team-details/TeamFocusAreas/components/TeamFocusAreasView';
import { useGetFocusAreasToDisplay } from '@/components/page/team-details/TeamFocusAreas/hooks/useGetFocusAreasToDisplay';
import td from '@/components/page/team-details/TeamDetails/TeamDetails.module.scss';
import tmv from '@/components/page/team-details/TeamMembers/components/TeamMembersView/TeamMembersView.module.scss';
import back from '@/components/ui/BackButton/BackButton.module.scss';
import shell from '@/app/teams/[id]/page.module.css';

import { TeamDetailsView } from '../team-profile/TeamDetailsView';
import { TeamAdminActions } from '../team-profile/TeamAdminActions';
import { TeamContactView } from '../team-profile/TeamContactView';
import { TeamFollowBlock } from '../team-profile/TeamFollowBlock';
import { MOCK_FOCUS_AREAS } from '../team-profile/mocks';
import local from '../team-profile/TeamProfile.module.scss';
import { acmeFollowers } from '../f1-who-viewed/mocks';

import { canEditTeam, mustAskToEdit, reviewsRequests } from './access';
import { AddMembers } from './AddMembers';
import { EditAccessModal } from './EditAccessModal';
import { EditMember } from './EditMember';
import { MemberRow, RequestRow } from './MemberRow';
import {
  ADMIN,
  DIRECTORY_MEMBERS,
  MOCK_FACTS,
  MOCK_TEAM,
  OTHER_MEMBERS,
  REQUESTER,
  SECOND_ADMIN,
  type MockMember,
  type Viewer,
} from './mocks';
import s from './TeamAdminRequest.module.scss';

export type RequestState = 'none' | 'pending' | 'approved' | 'declined';

const BackIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <path d="M11 14L5 8L11 2" stroke="#5E718D" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/**
 * The whole team page as /teams/[id] lays it out (shell, Back, header, Contact, Members, Focus
 * areas), composed the way f1-who-viewed's AcmeTeamPage composes it from team-profile's views.
 *
 * Production has no Admin tab on a team page, so the request lives where it acts:
 * - everyone on the team sees the same Edit, Add New and pencils a team admin sees. Without edit rights, each
 *   one opens "You can't edit this team yet": who can, who approves, Request edit access (standup 2026-12-28);
 * - the reviewer's "Edit access requests" block sits right above Members.
 * Without a request, a team admin makes someone else one on the person's row: pencil, Edit Team Member.
 * Delete stays Directory-admin only, as in production TeamDetails (`isAdmin && Delete`).
 */
export function TeamPage({
  viewer,
  teamHasAdmin,
  request,
  onRequest,
  onRequestChange,
}: {
  viewer: Viewer;
  teamHasAdmin: boolean;
  request: RequestState;
  onRequest: () => void;
  onRequestChange: (request: RequestState) => void;
}) {
  const hasEditAccess = canEditTeam(viewer);
  const reviewer = reviewsRequests(viewer);
  const mustAsk = mustAskToEdit(viewer);
  const team = MOCK_TEAM as unknown as ITeam;
  const [askOpen, setAskOpen] = useState(false);
  /** An edit control's action, or the request modal for a member without edit rights. */
  const guarded = (action: () => void) => (mustAsk ? () => setAskOpen(true) : action);

  // Focus areas' Edit shows on production's isTeamLeaderOrAdmin; every viewer here sees it.
  const userInfo = useMemo(() => ({ leadingTeams: [MOCK_TEAM.id] }) as unknown as IUserInfo, []);
  const focusToDisplay = useGetFocusAreasToDisplay(MOCK_FOCUS_AREAS, []);

  const [members, setMembers] = useState(() => [...(teamHasAdmin ? [ADMIN] : []), REQUESTER, ...OTHER_MEMBERS]);
  const [adminIds, setAdminIds] = useState<string[]>(() => [
    ...(teamHasAdmin ? [ADMIN.id, SECOND_ADMIN.id] : []),
    ...(request === 'approved' ? [REQUESTER.id] : []),
  ]);
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const viewerId = viewer === 'approved' ? REQUESTER.id : viewer === 'team-admin' ? ADMIN.id : null;
  const editing = members.find((m) => m.id === editingId);

  const setAdmin = (id: string, on: boolean) =>
    setAdminIds((prev) => (on ? [...prev.filter((x) => x !== id), id] : prev.filter((x) => x !== id)));

  const approve = () => {
    setAdmin(REQUESTER.id, true);
    onRequestChange('approved');
  };

  const saveMember = (id: string, isAdmin: boolean) => {
    setAdmin(id, isAdmin);
    // Making them admin answers their waiting request; taking it away clears the old answer.
    if (id === REQUESTER.id) {
      if (isAdmin) onRequestChange('approved');
      else if (request === 'approved') onRequestChange('none');
    }
    setEditingId(null);
  };

  const removeMember = (id: string) => {
    setMembers((prev) => prev.filter((m) => m.id !== id));
    setAdmin(id, false);
    if (id === REQUESTER.id) onRequestChange('none');
    setEditingId(null);
  };

  const addMembers = (added: { member: MockMember; isAdmin: boolean }[]) => {
    setMembers((prev) => [...prev, ...added.map(({ member }) => member)]);
    added.forEach(({ member, isAdmin }) => setAdmin(member.id, isAdmin));
    setAdding(false);
  };

  const actions =
    viewer === 'directory-admin' ? (
      <TeamAdminActions teamName={MOCK_TEAM.name} />
    ) : (
      <div className={td.actions}>
        {viewer === 'pending' && <Badge>Edit access requested</Badge>}
        <EditButton onClick={guarded(() => {})} />
      </div>
    );

  return (
    <div className={shell.teamDetail}>
      <div className={back.subheader}>
        <button type="button" className={back.backBtn}>
          <BackIcon /> Back
        </button>
      </div>

      <div className={shell.teamDetail__container}>
        <div className={shell.teamDetail__Container__details}>
          <TeamDetailsView
            team={team}
            facts={MOCK_FACTS}
            headerAction={
              <div className={local.teamHeaderCluster}>
                <div className={local.adminActionsCorner}>{actions}</div>
                <TeamFollowBlock count={acmeFollowers.length} followers={acmeFollowers} />
              </div>
            }
          />
        </div>

        <div className={shell.teamDetail__container__contact}>
          <TeamContactView team={team} />
        </div>

        {reviewer && request !== 'none' && (
          <DetailsSection>
            <DetailsSectionHeader title="Edit access requests" />
            <div className={tmv.membersList} aria-live="polite">
              {request === 'pending' ? (
                <RequestRow member={REQUESTER}>
                  <Button size="s" style="border" variant="neutral" onClick={() => onRequestChange('declined')}>
                    Decline
                  </Button>
                  <Button size="s" onClick={approve}>
                    Make team admin
                  </Button>
                </RequestRow>
              ) : (
                <p className={s.requestResult}>
                  {request === 'approved'
                    ? `${REQUESTER.name} is now a team admin and can edit ${MOCK_TEAM.name}.`
                    : `Request declined. ${REQUESTER.name} can ask again later.`}
                </p>
              )}
            </div>
          </DetailsSection>
        )}

        <div className={shell.teamDetail__container__member}>
          {editing ? (
            <DetailsSection editView>
              <EditMember
                member={editing}
                isAdmin={adminIds.includes(editing.id)}
                canSetAdmin={editing.id !== viewerId}
                onSave={(isAdmin) => saveMember(editing.id, isAdmin)}
                onRemove={() => removeMember(editing.id)}
                onClose={() => setEditingId(null)}
              />
            </DetailsSection>
          ) : adding ? (
            <DetailsSection editView>
              <AddMembers
                candidates={[REQUESTER, ...OTHER_MEMBERS, ...DIRECTORY_MEMBERS].filter(
                  (c) => !members.some((m) => m.id === c.id),
                )}
                onSave={addMembers}
                onClose={() => setAdding(false)}
              />
            </DetailsSection>
          ) : (
            <DetailsSection>
              <DetailsSectionHeader title={`Members (${members.length})`}>
                <div className={s.headerActions}>
                  <HeaderActionBtn onClick={guarded(() => setAdding(true))}>
                    <Image loading="lazy" alt="" src="/icons/add-blue.svg" height={16} width={16} />
                    Add New
                  </HeaderActionBtn>
                </div>
              </DetailsSectionHeader>
              <div className={tmv.membersList}>
                {members.map((m, index) => (
                  <MemberRow
                    key={m.id}
                    member={m}
                    showBorder={index < members.length - 1}
                    hasEditAccess
                    showAdminBadge={hasEditAccess && adminIds.includes(m.id)}
                    onEdit={guarded(() => setEditingId(m.id))}
                  />
                ))}
              </div>
            </DetailsSection>
          )}
        </div>

        <DetailsSection>
          <TeamFocusAreasView
            team={team}
            userInfo={userInfo}
            focusAreas={focusToDisplay}
            toggleIsEditMode={guarded(() => {})}
          />
        </DetailsSection>
      </div>

      <EditAccessModal
        isOpen={askOpen}
        onClose={() => setAskOpen(false)}
        teamName={MOCK_TEAM.name}
        editors={members.filter((m) => adminIds.includes(m.id)).map((m) => ({ id: m.id, name: m.name }))}
        pending={viewer === 'pending'}
        onRequest={() => {
          setAskOpen(false);
          onRequest();
        }}
      />
    </div>
  );
}
