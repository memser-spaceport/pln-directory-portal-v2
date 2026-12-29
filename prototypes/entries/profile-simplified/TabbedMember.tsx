'use client';

import { useState } from 'react';
import clsx from 'clsx';

import { BackButton } from '@/components/ui/BackButton';
import { Button } from '@/components/common/Button';
import { CalendarBlankIcon } from '@/components/icons';
import {
  DetailsSection,
  DetailsSectionHeader,
  DetailsSectionGreyContentContainer,
} from '@/components/common/profile/DetailsSection';
import { formatTimeAgo } from '@/utils/formatTimeAgo';
import { PostCard } from '@/components/page/member-details/ForumActivity/components/ForumActivityCardsList/components/PostCard';
import { CommentCard } from '@/components/page/member-details/ForumActivity/components/ForumActivityCardsList/components/CommentCard';
import list from '@/components/page/member-details/ForumActivity/components/ForumActivityCardsList/ForumActivityCardsList.module.scss';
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
import { PAST_EVENTS, gatheringOf } from '../member-events-going/mocks';
import { IntroPress } from '../profile-shared/GetInTouchCard';
import { SuggestedRail, SUGGESTED_MEMBERS } from '../profile-shared/SuggestedRail';
import { useRequestIntro } from '../intro-shared/useRequestIntro';
import { RequestIntroButton } from '../intro-shared/RequestIntroButton';
import { FollowPill } from '../follow-shared/FollowPill';
import { Body, PinIcon, SideLines, useFollow } from './CenteredLayout';
import { OwnerOnlyCard } from './SimplifiedMember';
import { GroupSessionsCard } from './GroupSessionsCard';
import { TeamUpdatesCard } from './TeamUpdatesCard';
import { Dot, KindPills, LatestCards, ProfileLinks, TabbedHeader, type LatestItem } from './TabbedFrame';
import c from './CenteredLayout.module.scss';
import s from './TabbedTeam.module.scss';

/**
 * "Version: Tabs" for a member (?version=tabs): the team page's frame, for a
 * person. From the same 2026-12-21 standup, which asked for the team's tabs on
 * member profiles and found one "Activity" tab unclear.
 * 1. The same compact header: photo, name, role and team, place, tags, with
 *    Schedule Meeting and Follow beside them.
 * 2. Activity splits into what it held: Events and Forum, each with a count.
 * 3. Overview is who they are: About, one card each for the next event, the
 *    last post and the last comment, then Teams, Experience, Contributions
 *    and Repositories.
 * 4. The right column holds what office hours are for, with the intro as the
 *    second way in, then Details, where Contact Details' links now live.
 *    Schedule Meeting is not repeated there.
 * 5. Updates from their teams stay on the right, as on the page today: they
 *    are the team's news, not something this person did, so they get no tab.
 * 6. On her own profile the corner is Edit profile, and "Not on your public
 *    profile" leads Overview.
 * 7. Someone who hosts open sessions (group-office-hours) gets a Group
 *    sessions card under About. 1:1 office hours stay on the right.
 * 8. With no office hours there is nothing to schedule, so Request an intro
 *    takes the header's main press and the Office hours card goes. On her own
 *    profile the card stays, to add them.
 */

/* Projects and Team news belong to the two leaner layouts (`TabbedMemberLean`); this one falls back to Overview. */
export const MEMBER_TABS = ['overview', 'projects', 'events', 'forum', 'team-news'] as const;
export type MemberTab = (typeof MEMBER_TABS)[number];

const m = MOCK_MEMBER;
const firstName = m.name.split(' ')[0];
const primaryTeam = m.teams.find((t) => t.mainTeam) ?? m.teams[0];
const TAGS = ['Founder', ...(m.openToWork ? ['Open to Collaborate'] : []), ...m.skills.map((sk) => sk.title)].map(
  (title) => ({ title }),
);

export function TabbedMember({
  tab: asked,
  onTab,
  isOwner = false,
  hasOfficeHours = true,
}: {
  tab: MemberTab;
  onTab: (tab: MemberTab) => void;
  isOwner?: boolean;
  hasOfficeHours?: boolean;
}) {
  const intro = useRequestIntro();
  const follow = useFollow(m.name);
  const viewer = isOwner ? 'owner' : 'member';
  const upcoming = useVisibleUpcoming(viewer);

  const counted: { value: MemberTab; label: string; count: number }[] = [
    { value: 'events' as const, label: 'Events', count: upcoming.length + PAST_EVENTS.length },
    { value: 'forum' as const, label: 'Forum', count: MOCK_FORUM_POSTS.length + MOCK_FORUM_COMMENTS.length },
  ].filter((t) => t.count > 0);
  const tab = counted.some((t) => t.value === asked) ? asked : 'overview';

  const today = new Date().toISOString().slice(0, 10);
  const next = [...upcoming]
    .filter((e) => e.endDate >= today)
    .sort((a, b) => a.startDate.localeCompare(b.startDate))[0];
  const post = MOCK_FORUM_POSTS[0];
  const comment = MOCK_FORUM_COMMENTS[0];
  const latest: LatestItem[] = [
    ...(next
      ? [
          {
            key: next.uid,
            kind: isOwner ? 'You’re going to' : 'Going to',
            title: next.name,
            time: `${next.range} · ${gatheringOf(next).city}`,
            onOpen: () => onTab('events'),
          },
        ]
      : []),
    ...(post
      ? [
          {
            key: `p-${post.tid}`,
            kind: 'Forum post',
            title: post.titleRaw,
            time: formatTimeAgo(new Date(post.timestamp).toISOString()),
            href: `/forum/topics/${post.cid}/${post.tid}`,
          },
        ]
      : []),
    ...(comment
      ? [
          {
            key: `c-${comment.pid}`,
            kind: 'Commented on',
            title: comment.topic.titleRaw,
            time: formatTimeAgo(new Date(comment.timestamp).toISOString()),
            href: `/forum/topics/${comment.category.cid}/${comment.tid}`,
          },
        ]
      : []),
  ];

  return (
    <div className={c.page}>
      <div className={c.container}>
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
                <>
                  {hasOfficeHours ? (
                    <button
                      type="button"
                      className={clsx(office.primaryButton, mp.scheduleBtn, mp.scheduleBtnS, c.press)}
                      onClick={() => window.open(m.officeHours, '_blank', 'noopener')}
                    >
                      <CalendarBlankIcon className={mp.scheduleGlyph} aria-hidden="true" />
                      Schedule Meeting
                    </button>
                  ) : (
                    <RequestIntroButton
                      requested={intro.requested(m.id)}
                      onClick={() => intro.request({ uid: m.id, name: m.name, kind: 'member' })}
                      name={m.name}
                      size="s"
                      className={c.press}
                    />
                  )}
                  <FollowPill
                    following={follow.following}
                    onToggle={follow.toggle}
                    name={m.name}
                    size="s"
                    className={c.press}
                  />
                </>
              )}
            </div>
          }
          tags={TAGS}
          tab={tab}
          onTab={onTab}
          counted={counted}
        />

        <div className={clsx(s.longSide, tab !== 'overview' && s.sideOffOnPhone)}>
          <Body
            main={
              <>
                {tab === 'overview' && (
                  <>
                    {isOwner && <OwnerOnlyCard />}
                    <DetailsSection classes={{ root: mp.card }}>
                      <DetailsSectionHeader title="About" />
                      <DetailsSectionGreyContentContainer>
                        <p className={clsx(c.aboutLong, s.bio)}>{m.bio}</p>
                      </DetailsSectionGreyContentContainer>
                    </DetailsSection>
                  </>
                )}
                {/* Hidden rather than unmounted on the other tabs, so added and edited sessions are kept. */}
                <div style={tab === 'overview' ? undefined : { display: 'none' }}>
                  <GroupSessionsCard firstName={firstName} isOwner={isOwner} />
                </div>
                {tab === 'overview' && (
                  <>
                    {latest.length > 0 && (
                      <DetailsSection classes={{ root: mp.card }}>
                        <DetailsSectionHeader title="Latest activity" />
                        <LatestCards items={latest} />
                      </DetailsSection>
                    )}
                    <TeamsCard />
                    <ExperienceCard />
                    <ContributionsCard />
                    <RepositoriesCard />
                  </>
                )}
                {tab === 'events' && <MemberEventsSection viewer={viewer} firstName={firstName} showAll />}
                {tab === 'forum' && <ForumTab />}
              </>
            }
            side={
              <>
                {isOwner && !hasOfficeHours && (
                  <DetailsSection>
                    <DetailsSectionHeader title="Office hours" />
                    <p className={s.sideNote}>
                      Let members book short calls with you. Without them, people can only ask the PL team for an intro.
                    </p>
                    <Button style="border" variant="neutral" size="s" className={clsx(s.sidePress, s.addPress)}>
                      Add office hours
                    </Button>
                  </DetailsSection>
                )}
                {hasOfficeHours && (
                  <DetailsSection>
                    <DetailsSectionHeader title="Office hours" />
                    <SideLines
                      lines={[
                        [isOwner ? 'You’re interested in' : 'Interested in', m.ohInterest.join(', ')],
                        [isOwner ? 'You can help with' : 'Can help with', m.ohHelpWith.join(', ')],
                        ['Past bookings', String(m.scheduleMeetingCount)],
                      ]}
                    />
                    <div className={s.sideAction}>
                      {isOwner ? (
                        <Button style="border" variant="neutral" size="s" className={s.sidePress}>
                          Edit office hours
                        </Button>
                      ) : (
                        <>
                          <p className={s.sideNote}>Don&apos;t know {firstName}? The PL team can introduce you.</p>
                          <IntroPress
                            name={m.name}
                            primary={false}
                            requested={intro.requested(m.id)}
                            onRequest={() => intro.request({ uid: m.id, name: m.name, kind: 'member' })}
                          />
                        </>
                      )}
                    </div>
                  </DetailsSection>
                )}
                <DetailsSection>
                  <DetailsSectionHeader title="Contact Details" />
                  <ProfileLinks
                    kind="member"
                    links={[
                      { type: 'email', value: m.email, text: m.email },
                      /* Discord has no profile page to open, so the handle is what's useful. */
                      { type: 'discord', value: m.discordHandle, text: m.discordHandle },
                      { type: 'linkedin', value: m.linkedinHandle },
                      { type: 'telegram', value: m.telegramHandle },
                      { type: 'twitter', value: m.twitter },
                      { type: 'bluesky', value: m.blueskyHandle },
                      { type: 'github', value: m.githubHandle },
                    ]}
                  />
                </DetailsSection>
                <TeamUpdatesCard teams={m.teams} firstName={firstName} />
                <SuggestedRail kind="member" items={SUGGESTED_MEMBERS} className={s.suggested} />
              </>
            }
          />
        </div>
      </div>
      {intro.layer}
      {follow.layer}
    </div>
  );
}

type ForumKind = 'all' | 'posts' | 'comments';

/* Production's cards, newest first. Posts and comments are pills, as on the
   team's News tab, because a second row of tabs under the page's own reads as
   one control drawn twice. */
export function ForumTab() {
  const [kind, setKind] = useState<ForumKind>('all');
  const entries = [
    ...MOCK_FORUM_POSTS.map((post) => ({ kind: 'posts' as const, at: post.timestamp, post })),
    ...MOCK_FORUM_COMMENTS.map((comment) => ({ kind: 'comments' as const, at: comment.timestamp, comment })),
  ].sort((a, b) => Number(b.at) - Number(a.at));
  const kinds = [
    { id: 'all' as const, label: 'All', count: entries.length },
    { id: 'posts' as const, label: 'Posts', count: MOCK_FORUM_POSTS.length },
    { id: 'comments' as const, label: 'Comments', count: MOCK_FORUM_COMMENTS.length },
  ].filter((k) => k.count > 0);

  return (
    <DetailsSection classes={{ root: mp.card }}>
      <KindPills label="Filter forum activity" kinds={kinds} value={kind} onChange={setKind} />
      <div className={clsx(list.root, s.forumList)}>
        {entries
          .filter((e) => kind === 'all' || e.kind === kind)
          .map((e, i) =>
            e.kind === 'posts' ? (
              <PostCard key={`p-${e.post.tid}`} post={e.post} memberUid={m.id} memberName={m.name} position={i} />
            ) : (
              <CommentCard
                key={`c-${e.comment.pid}`}
                comment={e.comment}
                memberUid={m.id}
                memberName={m.name}
                position={i}
              />
            ),
          )}
      </div>
    </DetailsSection>
  );
}
