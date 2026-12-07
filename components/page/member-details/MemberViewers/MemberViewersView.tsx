'use client';

import { useEffect, useRef } from 'react';
import { useSearchParams } from 'next/navigation';

import { useMemberAnalytics } from '@/analytics/members.analytics';
import type { MemberViewersResponse } from '@/services/members/member-viewers.service';
import { viewersHeading } from '@/components/page/team-details/TeamViewers/copy';
import { OutsideNetworkRow } from '@/components/page/team-details/TeamViewers/OutsideNetworkRow';
import { ViewerRow } from '@/components/page/team-details/TeamViewers/ViewerRow';

import { MemberMissingFieldsCard } from './MemberMissingFieldsCard';
import { MemberViewersHeader } from './MemberViewersHeader';
import { knownMemberMissingFields, profileViewersLine } from './copy';

import s from '@/components/page/team-details/TeamViewers/TeamViewers.module.scss';

interface Props {
  data: MemberViewersResponse;
}

/**
 * Who viewed the member's profile in the API's window (`windowDays`, 30 days), for that member only (LAB-3547). Built
 * like the F1 team viewers page: no design of its own. The page reaches here only with a list the API allowed this
 * visitor to see, so the missing-fields card needs no edit check of its own.
 */
export function MemberViewersView({ data }: Props) {
  const { member, total, viewers, windowDays, outsideNetwork } = data;
  const outsideCount = outsideNetwork.count;
  const missing = knownMemberMissingFields(data.missing);
  const analytics = useMemberAnalytics();
  const searchParams = useSearchParams();

  /* Once per page load. `useMemberAnalytics` hands back new functions every render, so the guard is a ref. */
  const viewedSent = useRef(false);
  useEffect(() => {
    if (viewedSent.current) return;
    viewedSent.current = true;
    analytics.onMemberViewersPageViewed({
      memberUid: member.uid,
      viewerCount: total,
      investorCount: viewers.filter((viewer) => viewer.isInvestor).length,
      missing,
      utm_source: searchParams?.get('utm_source') ?? null,
      utm_campaign: searchParams?.get('utm_campaign') ?? null,
    });
  }, [analytics, member.uid, missing, searchParams, total, viewers]);

  return (
    <div className={s.page}>
      <MemberViewersHeader
        memberUid={member.uid}
        backLabel="your profile"
        title="Who viewed your profile"
        subtitle={profileViewersLine(total, windowDays, outsideCount)}
      />

      <div className={s.main}>
        <section className={s.list} aria-label="Viewers">
          <div className={s.listHeader}>
            <h2 className={s.listTitle}>{viewersHeading(total, windowDays)}</h2>
          </div>
          {viewers.length > 0 || outsideCount > 0 ? (
            <ul className={s.rows}>
              {viewers.map((viewer, index) => (
                <ViewerRow
                  key={viewer.memberUid}
                  viewer={viewer}
                  onClick={() =>
                    analytics.onMemberViewersMemberClicked({
                      memberUid: member.uid,
                      viewerUid: viewer.memberUid,
                      position: index + 1,
                      isInvestor: viewer.isInvestor,
                    })
                  }
                />
              ))}
              {outsideCount > 0 && <OutsideNetworkRow outsideNetwork={outsideNetwork} />}
            </ul>
          ) : (
            <p className={s.emptyLine}>When signed-in members open your profile, they show up here.</p>
          )}
        </section>

        <p className={s.note}>
          Only signed-in members who opened your profile are counted. Someone who came back counts once.
        </p>
      </div>

      {missing.length > 0 && (
        <aside className={s.rail}>
          <MemberMissingFieldsCard
            memberUid={member.uid}
            missing={missing}
            onUpdateClick={() => analytics.onMemberViewersUpdateProfileClicked({ memberUid: member.uid, missing })}
          />
        </aside>
      )}
    </div>
  );
}
