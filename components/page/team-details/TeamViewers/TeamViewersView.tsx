'use client';

import { useEffect, useRef } from 'react';
import { useSearchParams } from 'next/navigation';

import { useTeamAnalytics } from '@/analytics/teams.analytics';
import { useCurrentUserStore } from '@/services/auth/store';
import type { TeamViewersResponse } from '@/services/teams/team-viewers.service';
import { isTeamLeaderOrAdmin } from '@/components/page/team-details/utils/isTeamLeaderOrAdmin';

import { MissingFieldsCard } from './MissingFieldsCard';
import { OutsideNetworkRow } from './OutsideNetworkRow';
import { TeamViewersHeader } from './TeamViewersHeader';
import { ViewerRow } from './ViewerRow';
import { knownMissingFields, membersViewedLine, viewersCountedNote, viewersHeading } from './copy';

import s from './TeamViewers.module.scss';

interface Props {
  data: TeamViewersResponse;
}

/**
 * Who viewed a team's profile in the API's window (`windowDays`, 14 days since LAB-3534), for its members
 * (LAB-3534) and directory admins. Figma "F1 landing · Who viewed Acme" (13404:1192). The
 * page reaches here only with a list the API allowed this visitor to see.
 */
export function TeamViewersView({ data }: Props) {
  const { team, total, roleMixLabel, viewers, windowDays, outsideNetwork } = data;
  const outsideCount = outsideNetwork.count;
  const missing = knownMissingFields(data.missing);
  const analytics = useTeamAnalytics();
  const searchParams = useSearchParams();
  /* The "Missing from your team profile" card is a way into the edit form, so it is only for a viewer who may edit
     the team: the rule `TeamDetails` applies to `?edit=profile` (LAB-3534). Every team member sees the list; a
     non-lead member gets no card. The store holds the cookie copy before the first paint, so a lead sees the card
     at once; a directory admin's permission may arrive only with the API copy, and the card appears then. */
  const { currentUser } = useCurrentUserStore();
  const canEditTeam = isTeamLeaderOrAdmin(currentUser, team.uid);

  /* Once per page load. `useTeamAnalytics` hands back new functions every render, so the guard is a ref. */
  const viewedSent = useRef(false);
  useEffect(() => {
    if (viewedSent.current) return;
    viewedSent.current = true;
    analytics.onTeamViewersPageViewed({
      teamUid: team.uid,
      viewerCount: total,
      investorCount: viewers.filter((viewer) => viewer.isInvestor).length,
      missing,
      utm_source: searchParams?.get('utm_source') ?? null,
      utm_campaign: searchParams?.get('utm_campaign') ?? null,
    });
  }, [analytics, missing, searchParams, team.uid, total, viewers]);

  return (
    <div className={s.page}>
      <TeamViewersHeader
        teamUid={team.uid}
        teamName={team.name}
        subtitle={membersViewedLine(total, team.name, windowDays, outsideCount)}
      />

      <div className={s.main}>
        <section className={s.list} aria-label="Viewers">
          <div className={s.listHeader}>
            <h2 className={s.listTitle}>{viewersHeading(total, windowDays)}</h2>
            {roleMixLabel && <p className={s.roleMix}>{roleMixLabel}</p>}
          </div>
          {viewers.length > 0 || outsideCount > 0 ? (
            <ul className={s.rows}>
              {viewers.map((viewer, index) => (
                <ViewerRow
                  key={viewer.memberUid}
                  viewer={viewer}
                  onClick={() =>
                    analytics.onTeamViewersMemberClicked({
                      teamUid: team.uid,
                      memberUid: viewer.memberUid,
                      position: index + 1,
                      isInvestor: viewer.isInvestor,
                    })
                  }
                />
              ))}
              {outsideCount > 0 && <OutsideNetworkRow outsideNetwork={outsideNetwork} />}
            </ul>
          ) : (
            <p className={s.emptyLine}>When signed-in members open {team.name}’s team page, they show up here.</p>
          )}
        </section>

        <p className={s.note}>{viewersCountedNote(team.name, outsideCount)}</p>
      </div>

      {canEditTeam && missing.length > 0 && (
        <aside className={s.rail}>
          <MissingFieldsCard
            teamUid={team.uid}
            teamName={team.name}
            missing={missing}
            onUpdateClick={() => analytics.onTeamViewersUpdateProfileClicked({ teamUid: team.uid, missing })}
          />
        </aside>
      )}
    </div>
  );
}
