'use client';

import { useState } from 'react';
import Link from 'next/link';
import clsx from 'clsx';
import type { ITeam } from '@/types/teams.types';
import type { IMember } from '@/types/members.types';
import type { TeamNewsEventType } from '@/types/team-news.types';

import { BackButton } from '@/components/ui/BackButton';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { SafeHtml } from '@/components/ui/SafeHtml';
import {
  DetailsSection,
  DetailsSectionHeader,
  DetailsSectionGreyContentContainer,
  HeaderActionBtn,
} from '@/components/common/profile/DetailsSection';
import { EditButton } from '@/components/common/profile/EditButton';
import { useDefaultAvatar } from '@/hooks/useDefaultAvatar';
import { formatTimeAgo } from '@/utils/formatTimeAgo';
import office from '@/components/page/member-details/OfficeHoursDetails/components/OfficeHoursView/OfficeHoursView.module.scss';

import { TeamOpenRolesView } from '../team-profile/TeamOpenRolesView';
import { TeamProjectsView } from '../team-profile/TeamProjectsView';
import { NewsCardView } from '../team-profile/NewsCardView';
import {
  MOCK_TEAM,
  MOCK_TEAM_FACTS,
  MOCK_FOLLOWERS,
  MOCK_MEMBERS,
  MOCK_TEAM_FOCUS_AREAS,
  MOCK_PROJECTS,
  MOCK_TEAM_ROLES,
  NEWS_COMMENT_THREADS,
  TEAM_FOLLOWER_COUNT,
} from '../team-profile/mocks';
import { TeamFollowBlock } from '../team-profile/TeamFollowBlock';
import { reviewerLine } from '../team-admin-request/access';
import { EditAccessModal } from '../team-admin-request/EditAccessModal';
import type { NewsItemWithPost } from '../news-shared/teamPosts';
import type { FeedComment } from '../newsfeed-v0/mocks';
import { FeedDetailModal, type FeedDetail } from '../newsfeed-v0/FeedDetailModal';
import { EVENT_TYPE_DOT_CLASS, EVENT_TYPE_HEX, EVENT_TYPE_LABEL } from '../newsfeed-v0/eventMeta';
import { TeamEventsSection, TEAM_EVENTS_COUNT } from '../member-events-going/TeamEventsSection';
import { TEAM_OFFICE_HOURS } from '../profile-agent-actions/mocks';
import { useRequestIntro } from '../intro-shared/useRequestIntro';
import { RequestIntroButton } from '../intro-shared/RequestIntroButton';
import { FollowPill } from '../follow-shared/FollowPill';
import { FollowToast } from '../follow-shared/FollowToast';
import mp from '../member-profile/MemberProfile.module.scss';
import { Body, PinIcon, SideLines, useFollow } from './CenteredLayout';
import { FundStats } from './SimplifiedTeam';
import { TeamDeals, TEAM_DEALS } from './TeamDeals';
import { TeamFoundersCard } from './TeamFoundersCard';
import { TeamPeopleCard } from './TeamPeopleCard';
import { Dot, KindPills, LatestCards, ProfileLinks, TabbedHeader } from './TabbedFrame';
import { TEAM_NEWS, newsLikes, newsViews } from './tabbedNews';
import c from './CenteredLayout.module.scss';
import s from './TabbedTeam.module.scss';

/**
 * "Version: Tabs" (?version=tabs, team only) — from the 2026-12-21 design
 * standup, after Y Combinator's company page: a short row of tabs with counts
 * right under a compact header, so a visitor sees at once that a team is
 * hiring or has launched something. Against Simplified:
 * 1. The header has no cover and no About: logo, name, facts, one line, tags,
 *    with Request an intro and Follow beside them. The tabs close the card.
 * 2. Open roles, news and events leave the page's one long column (news leaves
 *    the right rail) and each become a tab. A tab with nothing in it is not
 *    drawn.
 * 3. Overview keeps what says who they are: About, Fund details right under it
 *    for a fund, the latest funding, launch and partnership, Members, then the
 *    two newest roles with View all jobs, and Projects (order from the
 *    2026-12-28 standup: roles were second, and most readers aren't job hunting).
 * 4. News filters by the three kinds people look for and groups by year, so
 *    "2 launches in 2026" is a heading rather than something to count.
 * 5. The right column is one Details card that stays through every tab, so
 *    nothing moves when a tab is pressed: links first, then focus areas,
 *    membership and communities as text, because nine grey chips beside the
 *    header's own tags outweighed the content. The founders sit under it,
 *    apart from the rest of the team. On a phone both belong to Overview only,
 *    and come before About.
 * 6. Someone on the team (?viewer=owner) doesn't follow it or ask for an intro
 *    to it: that corner holds Edit and the follower count. Without edit rights,
 *    every Edit opens `team-admin-request`'s modal: who can edit, who approves.
 * 7. A team with active deals gets a Deals tab.
 *
 * `TabbedMember` is the same page for a person; `TabbedFrame` holds what they share.
 */

export const TEAM_TABS = ['overview', 'jobs', 'news', 'deals', 'events'] as const;
export type TeamTab = (typeof TEAM_TABS)[number];

const team = MOCK_TEAM as unknown as ITeam;
const teamName = team.name ?? 'this team';
const teamUid = team.id ?? 'protocol-labs';
const OH_NAMES = new Set(TEAM_OFFICE_HOURS.map((p) => p.name));
const MEMBERS_SHOWN = 3;
const bareUrl = (url: string) => url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
const titles = (items: { title: string }[]) => items.map((i) => i.title).join(', ');

type NewsKind = 'all' | 'funding' | 'launches' | 'partnerships';

/* Announcements and Other are read under All: as filters they'd say nothing
   about the team. Milestones join partnerships, since alone they draw almost
   no clicks on the home feed. */
const KINDS: { id: NewsKind; label: string; one: string; many: string; types?: TeamNewsEventType[] }[] = [
  { id: 'all', label: 'All', one: 'story', many: 'stories' },
  { id: 'funding', label: 'Funding', one: 'story', many: 'stories', types: ['FUNDING'] },
  { id: 'launches', label: 'Launches', one: 'launch', many: 'launches', types: ['LAUNCH'] },
  {
    id: 'partnerships',
    label: 'Partnerships & milestones',
    one: 'story',
    many: 'stories',
    types: ['PARTNERSHIP', 'MILESTONE'],
  },
];
const newsOf = (types?: TeamNewsEventType[]) =>
  types ? TEAM_NEWS.filter((n) => types.includes(n.eventType)) : TEAM_NEWS;

/* The newest story of each kind, for Overview. */
const LATEST = (['FUNDING', 'LAUNCH', 'PARTNERSHIP'] as const)
  .map((type) => TEAM_NEWS.find((n) => n.eventType === type))
  .filter((n): n is NewsItemWithPost => Boolean(n));

export function TabbedTeam({
  tab: asked,
  onTab,
  isMember = false,
}: {
  tab: TeamTab;
  onTab: (tab: TeamTab) => void;
  /** The reader is on this team, without edit rights. */
  isMember?: boolean;
}) {
  const [askOpen, setAskOpen] = useState(false);
  const [accessAsked, setAccessAsked] = useState(false);
  const [accessToast, setAccessToast] = useState(false);
  const openAsk = () => setAskOpen(true);
  const askAccess = () => {
    setAskOpen(false);
    setAccessAsked(true);
    setAccessToast(true);
    setTimeout(() => setAccessToast(false), 4000);
  };
  const [allMembers, setAllMembers] = useState(false);
  const [storyUid, setStoryUid] = useState<string | null>(null);
  const [liked, setLiked] = useState<Set<string>>(new Set());
  const [threads, setThreads] = useState<Record<string, FeedComment[]>>(NEWS_COMMENT_THREADS);
  const [likedComments, setLikedComments] = useState<Set<string>>(new Set());
  const intro = useRequestIntro();
  const follow = useFollow(teamName);
  const logo = useDefaultAvatar(teamName);

  const isFounder = (m: IMember) => m.teams.some((t) => t.id === teamUid && /founder/i.test(t.role ?? ''));
  const founders = MOCK_MEMBERS.filter(isFounder);
  const roster = MOCK_MEMBERS.filter((m) => !isFounder(m));
  const members = allMembers ? roster : roster.slice(0, MEMBERS_SHOWN);

  const counted: { value: TeamTab; label: string; count: number }[] = [
    { value: 'jobs' as const, label: 'Jobs', count: MOCK_TEAM_ROLES?.roles.length ?? 0 },
    { value: 'news' as const, label: 'News', count: TEAM_NEWS.length },
    { value: 'deals' as const, label: 'Deals', count: TEAM_DEALS.length },
    { value: 'events' as const, label: 'Events', count: TEAM_EVENTS_COUNT },
  ].filter((t) => t.count > 0);
  const tab = counted.some((t) => t.value === asked) ? asked : 'overview';

  const likesFor = (uid: string) => (newsLikes[uid] ?? 0) + (liked.has(uid) ? 1 : 0);
  const toggled = (uid: string) => (prev: Set<string>) => {
    const next = new Set(prev);
    if (!next.delete(uid)) next.add(uid);
    return next;
  };
  const toggleLike = (uid: string) => setLiked(toggled(uid));
  const threadFor = (uid: string) => threads[uid] ?? [];
  const addComment = (uid: string, text: string, parentUid?: string) =>
    setThreads((prev) => {
      const thread = prev[uid] ?? [];
      const comment: FeedComment = {
        uid: `c-${uid}-${thread.length + 1}-local`,
        author: 'You',
        role: 'Member',
        text,
        createdAt: new Date().toISOString(),
        parentUid,
        likes: 0,
      };
      return { ...prev, [uid]: [...thread, comment] };
    });

  const story = TEAM_NEWS.find((n) => n.uid === storyUid);
  const detail: FeedDetail | null = story
    ? {
        id: story.uid,
        kind: 'news',
        title: story.title,
        name: story.teamName,
        logoUrl: story.teamLogoUrl ?? logo,
        kicker: EVENT_TYPE_LABEL[story.eventType],
        kickerColor: EVENT_TYPE_HEX[story.eventType],
        summary: story.summary,
        time: story.eventDate,
        views: newsViews[story.uid] ?? 0,
        readUrl: story.sourceUrl ?? undefined,
        authored: Boolean(story.post),
        bodyHtml: story.post ? story.contentHtml : undefined,
      }
    : null;

  return (
    <div className={c.page}>
      <div className={c.container}>
        <BackButton to="/prototypes/teams" />

        <TabbedHeader
          picture={logo}
          name={teamName}
          facts={
            <>
              <span>Founded {MOCK_TEAM_FACTS.foundedYear}</span>
              <Dot />
              <span>{MOCK_TEAM_FACTS.teamSize} people</span>
              <Dot />
              <span className={clsx(c.factIcon, s.place)}>
                <PinIcon />
                {MOCK_TEAM_FACTS.location}
              </span>
            </>
          }
          corner={
            isMember ? (
              <div className={s.teamCorner}>
                <div className={s.editRow}>
                  {accessAsked && <Badge>Edit access requested</Badge>}
                  <EditButton onClick={openAsk} />
                </div>
                <TeamFollowBlock count={TEAM_FOLLOWER_COUNT} followers={MOCK_FOLLOWERS} />
              </div>
            ) : (
              <div className={s.presses}>
                <RequestIntroButton
                  requested={intro.requested(teamUid)}
                  onClick={() => intro.request({ uid: teamUid, name: teamName, kind: 'team' })}
                  name={teamName}
                  size="s"
                  className={c.press}
                />
                <FollowPill
                  following={follow.following}
                  onToggle={follow.toggle}
                  name={teamName}
                  size="s"
                  className={c.press}
                />
              </div>
            )
          }
          tagline={MOCK_TEAM.shortDescription}
          tags={[{ title: `Stage: ${MOCK_TEAM.fundingStage.title}` }, ...MOCK_TEAM.industryTags]}
          tab={tab}
          onTab={onTab}
          counted={counted}
        />

        <div className={clsx(s.underTabs, s.sideFirstOnPhone, tab !== 'overview' && s.sideOffOnPhone)}>
          <Body
            main={
              <>
                {tab === 'overview' && (
                  <>
                    <DetailsSection>
                      <DetailsSectionHeader title="About" />
                      <DetailsSectionGreyContentContainer>
                        <SafeHtml className={c.aboutLong} html={MOCK_TEAM.longDescription} />
                      </DetailsSectionGreyContentContainer>
                    </DetailsSection>
                    {team.isFund && <FundStats />}
                    {LATEST.length > 0 && (
                      <DetailsSection>
                        <DetailsSectionHeader title="Latest news">
                          <Button style="link" variant="primary" underline={false} onClick={() => onTab('news')}>
                            View all news
                          </Button>
                        </DetailsSectionHeader>
                        <LatestCards
                          items={LATEST.map((item) => ({
                            key: item.uid,
                            kind: EVENT_TYPE_LABEL[item.eventType],
                            dotClass: EVENT_TYPE_DOT_CLASS[item.eventType],
                            title: item.title,
                            time: formatTimeAgo(item.eventDate),
                            onOpen: () => setStoryUid(item.uid),
                          }))}
                        />
                      </DetailsSection>
                    )}
                    <div className={s.people}>
                      <TeamPeopleCard
                        teamId={teamUid}
                        teamName={teamName}
                        members={members as unknown as IMember[]}
                        title={founders.length > 0 ? 'Other members' : 'Members'}
                        action={isMember ? <HeaderActionBtn onClick={openAsk}>Add New</HeaderActionBtn> : undefined}
                        total={roster.length}
                        officeHours={OH_NAMES}
                        size="xs"
                        footer={
                          roster.length > MEMBERS_SHOWN ? (
                            <button type="button" className={c.showAll} onClick={() => setAllMembers((v) => !v)}>
                              {allMembers ? 'Show fewer' : `Show all ${roster.length} members`}
                            </button>
                          ) : undefined
                        }
                      />
                    </div>
                    <TeamOpenRolesView
                      group={MOCK_TEAM_ROLES}
                      onViewAll={() => onTab('jobs')}
                      applyClassName={clsx(office.primaryButton, mp.scheduleBtn)}
                    />
                    <TeamProjectsView team={team} projects={MOCK_PROJECTS} showAll />
                  </>
                )}

                {tab === 'jobs' && (
                  <TeamOpenRolesView
                    group={MOCK_TEAM_ROLES}
                    showAll
                    applyClassName={clsx(office.primaryButton, mp.scheduleBtn)}
                  />
                )}

                {tab === 'news' && (
                  <NewsTab
                    onOpen={setStoryUid}
                    likesFor={likesFor}
                    liked={liked}
                    onToggleLike={toggleLike}
                    commentsFor={(uid) => threadFor(uid).length}
                  />
                )}

                {tab === 'deals' && <TeamDeals />}

                {tab === 'events' && <TeamEventsSection teamName={teamName} showAll />}
              </>
            }
            side={
              <>
                <DetailsSection>
                  <DetailsSectionHeader title="Details">
                    {isMember && <EditButton onClick={openAsk} />}
                  </DetailsSectionHeader>
                  <ProfileLinks
                    kind="company"
                    links={[
                      { type: 'website', value: MOCK_TEAM.website, text: bareUrl(MOCK_TEAM.website) },
                      { type: 'email', value: MOCK_TEAM.contactMethod, text: bareUrl(MOCK_TEAM.contactMethod) },
                      { type: 'twitter', value: MOCK_TEAM.twitter },
                      { type: 'linkedin', value: MOCK_TEAM.linkedinHandle },
                      { type: 'telegram', value: MOCK_TEAM.telegramHandler },
                      { type: 'blog', value: MOCK_TEAM.blog },
                    ]}
                  />
                  <hr className={clsx(c.rule, s.sideRule)} />
                  <SideLines
                    lines={[
                      ['Focus areas', titles(MOCK_TEAM_FOCUS_AREAS)],
                      ['Membership', titles(MOCK_TEAM.membershipSources)],
                      ['Communities', titles(MOCK_TEAM.communityAffiliations)],
                    ]}
                  />
                </DetailsSection>
                <TeamFoundersCard teamId={teamUid} founders={founders} />
              </>
            }
          />
        </div>
      </div>

      <FeedDetailModal
        detail={detail}
        onClose={() => setStoryUid(null)}
        likeCount={detail ? likesFor(detail.id) : 0}
        liked={detail ? liked.has(detail.id) : false}
        onToggleLike={() => detail && toggleLike(detail.id)}
        citationStyle="off"
        showComments
        comments={detail ? threadFor(detail.id) : []}
        onAddComment={(text, parentUid) => detail && addComment(detail.id, text, parentUid)}
        isCommentLiked={(uid) => likedComments.has(uid)}
        onToggleCommentLike={(uid) => setLikedComments(toggled(uid))}
      />
      <EditAccessModal
        isOpen={askOpen}
        onClose={() => setAskOpen(false)}
        teamName={teamName}
        editors={founders.map((m) => ({ id: m.id, name: m.name }))}
        pending={accessAsked}
        onRequest={askAccess}
      />
      {accessToast && <FollowToast>Request sent. {reviewerLine(founders.length > 0)}</FollowToast>}
      {intro.layer}
      {follow.layer}
    </div>
  );
}

function NewsTab({
  onOpen,
  likesFor,
  liked,
  onToggleLike,
  commentsFor,
}: {
  onOpen: (uid: string) => void;
  likesFor: (uid: string) => number;
  liked: Set<string>;
  onToggleLike: (uid: string) => void;
  commentsFor: (uid: string) => number;
}) {
  const [kindId, setKindId] = useState<NewsKind>('all');
  const kinds = KINDS.map((k) => ({ ...k, count: newsOf(k.types).length })).filter((k) => k.count > 0);
  const kind = kinds.find((k) => k.id === kindId) ?? kinds[0];
  const items = newsOf(kind.types);
  const years = [...new Set(items.map((n) => n.eventDate.slice(0, 4)))];

  return (
    <DetailsSection>
      <KindPills label="Filter news" kinds={kinds} value={kind.id} onChange={setKindId} />

      {years.map((year) => {
        const inYear = items.filter((n) => n.eventDate.startsWith(year));
        return (
          <section key={year} className={s.year} aria-label={`News from ${year}`}>
            <h2 className={s.yearHead}>
              {year}
              <span className={s.yearCount}>
                {inYear.length} {inYear.length === 1 ? kind.one : kind.many}
              </span>
            </h2>
            <div className={c.newsList}>
              {inYear.map((item) => (
                <NewsCardView
                  key={item.uid}
                  item={item}
                  flat
                  hideTeam
                  views={newsViews[item.uid] ?? 0}
                  likes={likesFor(item.uid)}
                  liked={liked.has(item.uid)}
                  onToggleLike={() => onToggleLike(item.uid)}
                  comments={commentsFor(item.uid)}
                  onOpenComments={() => onOpen(item.uid)}
                  onShowMore={() => onOpen(item.uid)}
                />
              ))}
            </div>
          </section>
        );
      })}

      {/* The rail's second exit, kept: from this team's news to everyone's. */}
      <Link href="/prototypes/homepage?state=signed-in&view=news" className={s.feedLink}>
        All network updates ↗
      </Link>
    </DetailsSection>
  );
}
