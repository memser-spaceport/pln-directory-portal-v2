'use client';

import type { ReactNode } from 'react';
import clsx from 'clsx';

import { BackButton } from '@/components/ui/BackButton';
import { Button } from '@/components/common/Button';
import { CalendarBlankIcon } from '@/components/icons';
import {
  DetailsSection,
  DetailsSectionHeader,
  DetailsSectionGreyContentContainer,
} from '@/components/common/profile/DetailsSection';
import office from '@/components/page/member-details/OfficeHoursDetails/components/OfficeHoursView/OfficeHoursView.module.scss';

import {
  TeamsCard,
  ExperienceCard,
  ContributionsCard,
  RepositoriesCard,
} from '../member-profile/MemberProfilePrototype';
import { MOCK_FORUM_COMMENTS, MOCK_FORUM_POSTS } from '../member-profile/activityMocks';
import { MOCK_MEMBER } from '../member-profile/mocks';
import mp from '../member-profile/MemberProfile.module.scss';
import { MemberEventsSection, useVisibleUpcoming } from '../member-events-going/MemberEventsSection';
import { PAST_EVENTS } from '../member-events-going/mocks';
import { IntroPress } from '../profile-shared/GetInTouchCard';
import { SuggestedRail, SUGGESTED_MEMBERS } from '../profile-shared/SuggestedRail';
import { useRequestIntro } from '../intro-shared/useRequestIntro';
import { FollowPill } from '../follow-shared/FollowPill';
import { Body, PinIcon, SideLines, useFollow } from './CenteredLayout';
import { OwnerOnlyCard } from './SimplifiedMember';
import { GroupSessionsCard } from './GroupSessionsCard';
import { TeamUpdatesCard, teamUpdatesFor } from './TeamUpdatesCard';
import { Dot, ProfileLinks, TabbedHeader } from './TabbedFrame';
import { ForumTab, type MemberTab } from './TabbedMember';
import c from './CenteredLayout.module.scss';
import s from './TabbedTeam.module.scss';

export type LeanLayout = 'two' | 'one';

const m = MOCK_MEMBER;
const firstName = m.name.split(' ')[0];
const primaryTeam = m.teams.find((t) => t.mainTeam) ?? m.teams[0];
/* Role and team are in the facts line, so the tags are skills only. */
const TAGS = m.skills.map((sk) => ({ title: sk.title }));

/**
 * Two calmer takes on the member's Tabs version (standup 2026-12-28: "still too
 * busy"). What both change:
 * 1. One way in. Schedule Meeting left the header for the Office hours card;
 *    with no office hours that card is Request an intro instead. Never both.
 * 2. Overview is who the person is: About, Experience, Teams. The main team is
 *    in the header, so the list of teams comes after.
 * 3. Contributions and repositories moved to a Projects tab, and news from the
 *    person's teams to a Team news tab.
 * 4. Group sessions close Overview, since the feature isn't live yet. The
 *    Latest activity strip went: Events and Forum say it with their counts.
 *
 * `two` keeps the right column (office hours, contact, similar people).
 * `one` has no right column: office hours come right under the header, contact
 * links move into it, and similar people close the page.
 */
export function TabbedMemberLean({
  layout,
  tab: asked,
  onTab,
  isOwner = false,
  hasOfficeHours = true,
}: {
  layout: LeanLayout;
  tab: MemberTab;
  onTab: (tab: MemberTab) => void;
  isOwner?: boolean;
  hasOfficeHours?: boolean;
}) {
  const intro = useRequestIntro();
  const follow = useFollow(m.name);
  const viewer = isOwner ? 'owner' : 'member';
  const upcoming = useVisibleUpcoming(viewer);
  const one = layout === 'one';

  const counted: { value: MemberTab; label: string; count: number }[] = [
    { value: 'projects' as const, label: 'Projects', count: m.projectContributions.length + m.repositories.length },
    { value: 'events' as const, label: 'Events', count: upcoming.length + PAST_EVENTS.length },
    { value: 'forum' as const, label: 'Forum', count: MOCK_FORUM_POSTS.length + MOCK_FORUM_COMMENTS.length },
    { value: 'team-news' as const, label: 'Team news', count: teamUpdatesFor(m.teams).length },
  ].filter((t) => t.count > 0);
  const tab = counted.some((t) => t.value === asked) ? asked : 'overview';

  const links = (
    <ProfileLinks
      kind="member"
      links={[
        { type: 'email', value: m.email, text: one ? undefined : m.email },
        { type: 'discord', value: m.discordHandle, text: one ? undefined : m.discordHandle },
        { type: 'linkedin', value: m.linkedinHandle },
        { type: 'telegram', value: m.telegramHandle },
        { type: 'twitter', value: m.twitter },
        { type: 'bluesky', value: m.blueskyHandle },
        { type: 'github', value: m.githubHandle },
      ]}
    />
  );

  /* The page's one way in: office hours, or an intro when there are none. */
  const wayIn = (
    <DetailsSection classes={one ? { root: mp.card } : undefined}>
      <DetailsSectionHeader title={hasOfficeHours || isOwner ? 'Office hours' : 'Get in touch'} />
      {hasOfficeHours ? (
        <>
          <SideLines
            lines={[
              [isOwner ? 'You’re interested in' : 'Interested in', m.ohInterest.join(', ')],
              [isOwner ? 'You can help with' : 'Can help with', m.ohHelpWith.join(', ')],
            ]}
          />
          <div className={s.wayInPress}>
            {isOwner ? (
              <Button style="border" variant="neutral" size="s">
                Edit office hours
              </Button>
            ) : (
              <button
                type="button"
                className={clsx(office.primaryButton, mp.scheduleBtn, mp.scheduleBtnS)}
                onClick={() => window.open(m.officeHours, '_blank', 'noopener')}
              >
                <CalendarBlankIcon className={mp.scheduleGlyph} aria-hidden="true" />
                Schedule Meeting
              </button>
            )}
          </div>
        </>
      ) : isOwner ? (
        <>
          <p className={s.sideNote}>Let members book short calls with you.</p>
          <div className={s.wayInPress}>
            <Button style="border" variant="neutral" size="s">
              Add office hours
            </Button>
          </div>
        </>
      ) : (
        <>
          <p className={s.sideNote}>The PL team can introduce you to {firstName}.</p>
          <div className={s.wayInPress}>
            <IntroPress
              name={m.name}
              primary
              requested={intro.requested(m.id)}
              onRequest={() => intro.request({ uid: m.id, name: m.name, kind: 'member' })}
            />
          </div>
        </>
      )}
    </DetailsSection>
  );
  const suggested = <SuggestedRail kind="member" items={SUGGESTED_MEMBERS} className={s.suggested} />;

  const main: ReactNode = (
    <>
      {tab === 'overview' && (
        <>
          {isOwner && <OwnerOnlyCard />}
          {one ? wayIn : <div className={s.phoneOnly}>{wayIn}</div>}
          <DetailsSection classes={{ root: mp.card }}>
            <DetailsSectionHeader title="About" />
            <DetailsSectionGreyContentContainer>
              <p className={clsx(c.aboutLong, s.bio)}>{m.bio}</p>
            </DetailsSectionGreyContentContainer>
          </DetailsSection>
          <ExperienceCard />
          <TeamsCard />
        </>
      )}
      {/* Hidden rather than unmounted on the other tabs, so added and edited sessions are kept. */}
      <div style={tab === 'overview' ? undefined : { display: 'none' }}>
        <GroupSessionsCard firstName={firstName} isOwner={isOwner} />
      </div>
      {tab === 'overview' && one && suggested}
      {tab === 'projects' && (
        <>
          <ContributionsCard />
          <RepositoriesCard />
        </>
      )}
      {tab === 'events' && <MemberEventsSection viewer={viewer} firstName={firstName} showAll />}
      {tab === 'forum' && <ForumTab />}
      {tab === 'team-news' && <TeamUpdatesCard teams={m.teams} firstName={firstName} showAll />}
    </>
  );

  return (
    <div className={c.page}>
      <div className={clsx(c.container, one && s.oneColumn)}>
        <BackButton to="/members" />

        <TabbedHeader
          person
          picture={m.profile}
          name={m.name}
          facts={
            <>
              <span>{m.role}</span>
              <Dot />
              <a className={s.factLink} href={`/teams/${primaryTeam.id}`}>
                {primaryTeam.name}
              </a>
              <Dot />
              <span className={clsx(c.factIcon, s.place)}>
                <PinIcon />
                {m.locationLabel}
              </span>
            </>
          }
          corner={
            <div className={s.presses}>
              {isOwner ? (
                <Button style="border" variant="neutral" size="s" className={c.press}>
                  Edit profile
                </Button>
              ) : (
                <FollowPill
                  following={follow.following}
                  onToggle={follow.toggle}
                  name={m.name}
                  size="s"
                  className={c.press}
                />
              )}
            </div>
          }
          tags={TAGS}
          links={one ? links : undefined}
          tab={tab}
          onTab={onTab}
          counted={counted}
        />

        {one ? (
          <div className={c.main}>{main}</div>
        ) : (
          <div className={clsx(s.longSide, tab !== 'overview' && s.sideOffOnPhone)}>
            <Body
              main={main}
              side={
                <>
                  {/* On a phone this column comes last, so there the way in leads Overview instead. */}
                  <div className={s.wideOnly}>{wayIn}</div>
                  <DetailsSection>
                    <DetailsSectionHeader title="Contact Details" />
                    {links}
                  </DetailsSection>
                  {suggested}
                </>
              }
            />
          </div>
        )}
      </div>
      {intro.layer}
      {follow.layer}
    </div>
  );
}
