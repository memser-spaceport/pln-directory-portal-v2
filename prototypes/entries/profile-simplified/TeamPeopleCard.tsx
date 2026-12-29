'use client';

import clsx from 'clsx';
import type { IMember } from '@/types/members.types';

import { CalendarBlankIcon } from '@/components/icons';
import { DetailsSection, DetailsSectionHeader } from '@/components/common/profile/DetailsSection';
import { MemberCardBase } from '@/components/page/team-details/TeamMembers/components/MemberCardBase';
import { SkillsList } from '@/components/page/team-details/TeamMembers/components/SkillsList/SkillsList';
import { memberSkillTags } from '@/utils/member/memberSkillTags';

import list from '@/components/page/team-details/TeamMembers/components/TeamMembersView/TeamMembersView.module.scss';
import row from '@/components/page/team-details/TeamMembers/components/TeamMembersView/components/TeamMembersViewCard/TeamMembersViewCard.module.scss';

import { IntroOption } from '../profile-shared/ActionsArea';
import office from '@/components/page/member-details/OfficeHoursDetails/components/OfficeHoursView/OfficeHoursView.module.scss';
import mp from '../member-profile/MemberProfile.module.scss';
import s from './ProfileSimplified.module.scss';

/**
 * Members and "Meet <team>" as one card (2026-12-02, "Combine meet protocol
 * labs and members"). The office hours list named the same people the
 * Members list did, so office hours move onto those people's rows: a
 * Schedule Meeting press beside their skills. The intro, which reaches the
 * team rather than a named person, closes the card.
 *
 * Rows are production's TeamMembersViewCard rebuilt around MemberCardBase,
 * because that card is an <a> and a press cannot sit inside a link: here the
 * row is a div, the whole row still opens the profile, and the press stops
 * the click. Dropped: office hours' "Can help with" line (the member's own
 * Office Hours card carries it).
 */
export function TeamPeopleCard({
  teamId,
  teamName,
  members,
  total,
  officeHours,
  footer,
  intro,
  size,
  title = 'Members',
  action,
}: {
  teamId: string;
  teamName: string;
  members: IMember[];
  total: number;
  /** Names of members who take office hours. */
  officeHours: Set<string>;
  /** "Show all N members", under the list. */
  footer?: React.ReactNode;
  /** Left out when the intro lives in the rail's Get in touch card. */
  intro?: { requested: boolean; onRequest: () => void };
  size: 'xs' | 's';
  /** Before the count, when the card holds only some of the team. */
  title?: string;
  /** The header's action slot (Add New, for someone on the team). */
  action?: React.ReactNode;
}) {
  return (
    <DetailsSection>
      <DetailsSectionHeader title={`${title} (${total})`}>{action}</DetailsSectionHeader>
      <div className={list.membersList}>
        {members.map((member, index) => {
          const hasOh = officeHours.has(member.name);
          return (
            <div
              key={member.id ?? index}
              role="link"
              tabIndex={0}
              className={clsx(row.root, s.peopleRow)}
              onClick={() => window.open(`/members/${member.id}`, '_blank')}
            >
              <MemberCardBase
                member={member}
                teamId={teamId}
                className={clsx(row.member, { [row.memberBorder]: index < members.length - 1 })}
              >
                {/* One wrapper so the phone can stack skills over a full-width press. */}
                <div className={s.peopleRight}>
                  <div className={row.skills}>
                    <SkillsList skills={memberSkillTags(member)} />
                  </div>
                  {hasOh && (
                    /* The member page's Schedule Meeting, by class: production's
                       glossy OfficeHoursView `primaryButton` with the calendar
                       glyph (2026-12-02, "primary button with shining"). */
                    <button
                      type="button"
                      className={clsx(office.primaryButton, mp.scheduleBtn, size === 's' && mp.scheduleBtnS)}
                      aria-label={`Schedule a meeting with ${member.name}`}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <CalendarBlankIcon className={mp.scheduleGlyph} aria-hidden="true" />
                      Schedule Meeting
                    </button>
                  )}
                </div>
                <div className={row.actionIcon}>
                  <img loading="lazy" alt="" src="/icons/right-arrow-gray.svg" height={16} width={16} />
                </div>
              </MemberCardBase>
            </div>
          );
        })}
      </div>
      {footer}
      {intro && (
        <div className={s.peopleIntro}>
          <IntroOption
            lede={
              <>
                Don&apos;t know who to ask at {teamName}? Request the PL team to make an introduction.
                <br />
                Booking an office hours slot is faster than waiting for an intro.
              </>
            }
            name={teamName}
            requested={intro.requested}
            onRequest={intro.onRequest}
            primary={false}
            size={size}
          />
        </div>
      )}
    </DetailsSection>
  );
}
