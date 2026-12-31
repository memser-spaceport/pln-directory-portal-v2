'use client';

import { useCallback, useEffect, useRef, useState, useTransition } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';

import { SmallPhoto } from '@/components/ui/SmallPhoto/SmallPhoto';
import type { IMember } from '@/types/members.types';

import { useTeamAnalytics } from '@/analytics/teams.analytics';
import { revalidateTeamDetail } from '@/app/actions/teams.actions';
import { Button } from '@/components/common/Button';
import { DetailsSection, DetailsSectionHeader } from '@/components/common/profile/DetailsSection';
import { InfoCircleIconOutlined } from '@/components/icons';
import { toast } from '@/components/core/ToastContainer';
import { getDefaultAvatar } from '@/hooks/useDefaultAvatar';
import { useCurrentUserStore } from '@/services/auth/store';
import { MembersQueryKeys } from '@/services/members/constants';
import {
  useDecideTeamAdminRequest,
  useOpenTeamAdminRequests,
  useTeamAdminRequest,
} from '@/services/teams/hooks/useTeamAdminRequests';
import {
  TeamAdminRequestError,
  type TeamAdminRequest,
  type TeamAdminRequestDecision,
} from '@/services/teams/team-admin-requests.service';
import { hasTeamRight } from '@/utils/team/teamRights';

import { REVIEW_COPY, memberName } from './copy';

import s from './TeamEditAccess.module.scss';

interface Props {
  teamUid: string;
  teamName: string;
  members: IMember[];
  /** `?accessRequest=<uid>`, from the email to a reviewer. */
  linkedRequestUid: string | null;
}

/** "Edit access requests", above Members, for the people who review them (LAB-3817). The API decides who that is. */
export function EditAccessRequests({ teamUid, teamName, members, linkedRequestUid }: Props) {
  const { currentUser } = useCurrentUserStore();
  const viewerUid = currentUser?.uid;
  const router = useRouter();
  const queryClient = useQueryClient();
  const [, startTransition] = useTransition();
  const analytics = useTeamAnalytics();
  const sectionRef = useRef<HTMLDivElement>(null);

  /* The request to say something about: the one from the link, or one that somebody else answered first. */
  const [shownUid, setShownUid] = useState(linkedRequestUid);

  /* A Directory Admin may ask too: they review while the team has no lead and no Team Admin, else the API answers 403. */
  const mayReview = hasTeamRight(currentUser, teamUid, 'giveTeamAdmin');
  const { data: open, refetch } = useOpenTeamAdminRequests(teamUid, viewerUid, mayReview);
  const { data: shown, isError: shownFailed } = useTeamAdminRequest(teamUid, viewerUid, shownUid);
  const decide = useDecideTeamAdminRequest(teamUid, viewerUid);

  /* A role given by hand answers the request, and the page then gets a new member list. */
  const membersRead = useRef(members);
  useEffect(() => {
    if (membersRead.current === members) return;
    membersRead.current = members;
    if (mayReview) refetch();
  }, [members, mayReview, refetch]);

  const linked = shownUid && shown?.kind === 'found' ? shown.request : null;
  const requests = (mayReview && open) || [];
  const linkedIsOpen = linked?.status === 'OPEN';
  const rows =
    linkedIsOpen && !requests.some((request) => request.uid === linked.uid) ? [...requests, linked] : requests;

  let note: string | null = null;
  if (shownUid) {
    if (shown?.kind === 'forbidden') note = REVIEW_COPY.forbidden;
    else if (shown?.kind === 'not-found') note = REVIEW_COPY.notFound;
    else if (linked && !linkedIsOpen) note = REVIEW_COPY.result(linked, viewerUid);
    else if (shownFailed && !linked) note = REVIEW_COPY.linkFailed;
  }

  /* From the email: go to the request once, when there is something to see. The param stays in the address: without
     it, the refresh after a decision is a new page for the router, which then scrolls to the top. */
  const arrived = useRef(!linkedRequestUid);
  const hasAnswer = !!linked || !!note;
  useEffect(() => {
    if (arrived.current || !hasAnswer) return;
    arrived.current = true;
    const row = document.getElementById(rowId(linkedRequestUid!)) ?? sectionRef.current;
    row?.scrollIntoView({ block: 'center' });
  }, [hasAnswer, linkedRequestUid]);

  const readPageAgain = useCallback(async () => {
    /* The answer is saved by now: a failure here only leaves the page as it was, so it must not read as an error. */
    try {
      await revalidateTeamDetail();
    } catch (error) {
      console.error('Could not revalidate the team page:', error);
    }
    startTransition(() => router.refresh());
  }, [router]);

  const onDecide = async (request: TeamAdminRequest, decision: TeamAdminRequestDecision) => {
    try {
      await decide.mutateAsync({ requestUid: request.uid, decision });
    } catch (error) {
      const status = error instanceof TeamAdminRequestError ? error.status : undefined;
      if (status === 409) {
        setShownUid(request.uid);
        await readPageAgain();
      } else if (status === 403) {
        toast.error(REVIEW_COPY.forbidden);
        /* The viewer's role is gone. The page then hides what they may no longer do. */
        queryClient.invalidateQueries({ queryKey: [MembersQueryKeys.GET_MEMBER, viewerUid] });
      } else if (status === 404) toast.error(REVIEW_COPY.notFound);
      else toast.error(REVIEW_COPY.decideFailed);
      return;
    }
    analytics.onTeamAdminRequestDecided(decision, { teamUid });
    setShownUid(null);
    toast.success(decision === 'approve' ? REVIEW_COPY.approved(request, teamName) : REVIEW_COPY.declined(request));
    /* The pressed button is gone. Stay in the block when it still has requests. */
    sectionRef.current?.focus({ preventScroll: true });
    if (decision === 'approve') await readPageAgain();
  };

  if (rows.length === 0 && !note) return null;

  return (
    <div ref={sectionRef} tabIndex={-1} className={s.section}>
      <DetailsSection>
        <DetailsSectionHeader title={REVIEW_COPY.title} />
        {note && (
          <p className={s.note} role="status">
            {note}
          </p>
        )}
        {rows.length > 0 && (
          <>
            <ul className={s.requests}>
              {rows.map((request) => (
                <RequestRow
                  key={request.uid}
                  request={request}
                  isDeciding={decide.isPending}
                  onDecide={(decision) => onDecide(request, decision)}
                />
              ))}
            </ul>
            <p className={s.foot}>
              <InfoCircleIconOutlined width={14} height={14} aria-hidden="true" />
              {REVIEW_COPY.whatAdminsDo}
            </p>
          </>
        )}
      </DetailsSection>
    </div>
  );
}

const rowId = (uid: string) => `access-request-${uid}`;

interface RowProps {
  request: TeamAdminRequest;
  isDeciding: boolean;
  onDecide: (decision: TeamAdminRequestDecision) => void;
}

function RequestRow({ request, isDeciding, onDecide }: RowProps) {
  const { member } = request;
  const name = memberName(request);
  const joined = REVIEW_COPY.joined(member.joinedAt);

  return (
    <li id={rowId(request.uid)} className={s.request}>
      <div className={s.requestMain}>
        <SmallPhoto
          size={40}
          className={s.photo}
          src={member.imageUrl || getDefaultAvatar(name)}
          alt=""
          width={40}
          height={40}
          loading="lazy"
        />
        <div className={s.person}>
          <p className={s.personName}>{name}</p>
          {member.role && <p className={s.personLine}>{member.role}</p>}
          {joined && <p className={s.personLine}>{joined}</p>}
        </div>
        <div className={s.requestActions}>
          <Button
            size="s"
            style="border"
            variant="neutral"
            disabled={isDeciding}
            aria-label={`${REVIEW_COPY.decline} ${name}`}
            onClick={() => onDecide('decline')}
          >
            {REVIEW_COPY.decline}
          </Button>
          <Button
            size="s"
            disabled={isDeciding}
            aria-label={`${REVIEW_COPY.approve}: ${name}`}
            onClick={() => onDecide('approve')}
          >
            {REVIEW_COPY.approve}
          </Button>
        </div>
      </div>
      <p className={s.caution}>{REVIEW_COPY.caution(request)}</p>
    </li>
  );
}
