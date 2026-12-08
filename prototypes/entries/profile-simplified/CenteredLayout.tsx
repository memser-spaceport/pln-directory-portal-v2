'use client';

import { Fragment, useState, type ReactNode } from 'react';
import clsx from 'clsx';
import type { ITeam } from '@/types/teams.types';
import type { IMember } from '@/types/members.types';

import { BackButton } from '@/components/ui/BackButton';
import { Button } from '@/components/common/Button';
import { Tabs } from '@/components/common/Tabs';
import { TagsList } from '@/components/common/profile/TagsList';
import { SafeHtml } from '@/components/ui/SafeHtml';
import {
  DetailsSection,
  DetailsSectionHeader,
  DetailsSectionGreyContentContainer,
} from '@/components/common/profile/DetailsSection';
import { ProfileSocialLink } from '@/components/page/member-details/profile-social-link';
import { getProfileFromURL } from '@/utils/common.utils';
import { getContactLogoByProvider } from '@/utils/profile/getContactLogoByProvider';
import { useDefaultAvatar } from '@/hooks/useDefaultAvatar';
import { CalendarBlankIcon } from '@/components/icons';

import {
  TeamsCard,
  ExperienceCard,
  ContributionsCard,
  RepositoriesCard,
} from '../member-profile/MemberProfilePrototype';
import { MemberActivity } from '../member-profile/MemberActivity';
import { MemberTeamUpdates } from '../member-profile/MemberTeamUpdates';
import { MOCK_MEMBER } from '../member-profile/mocks';
import { MemberEventsSection } from '../member-events-going/MemberEventsSection';
import { TeamEventsSection } from '../member-events-going/TeamEventsSection';
import { TeamContactView } from '../team-profile/TeamContactView';
import { TeamOpenRolesView } from '../team-profile/TeamOpenRolesView';
import { TeamProjectsView } from '../team-profile/TeamProjectsView';
import { NewsCardView } from '../team-profile/NewsCardView';
import {
  MOCK_TEAM,
  MOCK_TEAM_FACTS,
  MOCK_MEMBERS,
  MOCK_TEAM_FOCUS_AREAS,
  MOCK_PROJECTS,
  MOCK_NEWS,
  MOCK_TEAM_ROLES,
  NEWS_LIKES,
  NEWS_VIEWS,
  commentCountFor,
} from '../team-profile/mocks';
import { TEAM_OFFICE_HOURS } from '../profile-agent-actions/mocks';
import { SuggestedRail, SUGGESTED_MEMBERS } from '../profile-shared/SuggestedRail';
import { GetInTouchCard, IntroPress } from '../profile-shared/GetInTouchCard';
import { useRequestIntro } from '../intro-shared/useRequestIntro';
import { RequestIntroButton } from '../intro-shared/RequestIntroButton';
import { FollowPill } from '../follow-shared/FollowPill';
import { FollowToast } from '../follow-shared/FollowToast';
import { TeamPeopleCard } from './TeamPeopleCard';
import { MAYA_REASONS, TEAM_REASONS } from './reasons';
import office from '@/components/page/member-details/OfficeHoursDetails/components/OfficeHoursView/OfficeHoursView.module.scss';
import mp from '../member-profile/MemberProfile.module.scss';
import contact from '@/components/page/member-details/contact-details/ContactDetails.module.scss';
import s from './CenteredLayout.module.scss';

/**
 * "Version: Cover" (?version=centered) — the member and team profiles on a social-profile frame
 * (reference: Whop's user page, 2026-12-02). What it changes against the
 * simplified layout:
 * 1. The header is one left-aligned column on a cover band: picture, name, the
 *    facts line, tags, the one-line about.
 * 2. Under it, two content-width presses — the main way
 *    to reach them (Schedule Meeting for a member with office hours, Request
 *    an intro for a team), then Follow (a relationship).
 * 3. Tabs under the presses, the header column's width.
 * 4. The body splits: tab content on the left; on the right "Get in touch
 *    about" (the reasons, and the second way in) and a Details card (Whop's
 *    "User" card: links, location, memberships).
 * On a phone it is one column and the right cards follow the content.
 */

const HANDLE_FIELD: Record<string, keyof typeof MOCK_MEMBER> = {
  email: 'email',
  linkedin: 'linkedinHandle',
  telegram: 'telegramHandle',
  twitter: 'twitter',
  bluesky: 'blueskyHandle',
  discord: 'discordHandle',
  github: 'githubHandle',
};

export function useFollow(name: string) {
  const [following, setFollowing] = useState(false);
  const [toast, setToast] = useState(false);
  const toggle = () =>
    setFollowing((prev) => {
      const next = !prev;
      setToast(next);
      if (next) setTimeout(() => setToast(false), 4000);
      return next;
    });
  const layer = toast ? (
    <FollowToast>
      You&apos;re following <strong>{name}</strong> — you&apos;ll get their updates in your feed.
    </FollowToast>
  ) : null;
  return { following, toggle, layer };
}

/* ---------------- Shared frame ---------------- */

export function Hero({
  picture,
  square,
  name,
  facts,
  tags,
  about,
  presses,
  tabs,
}: {
  picture: string;
  /** Teams: a rounded-square logo, as on the team page; people: a circle. */
  square?: boolean;
  name: string;
  facts: ReactNode;
  tags: { title: string }[];
  about?: ReactNode;
  presses: ReactNode;
  tabs?: ReactNode;
}) {
  return (
    <div className={s.hero}>
      <div className={s.cover} aria-hidden="true" />
      <div className={s.heroBody}>
        <img className={clsx(s.picture, square && s.pictureSquare)} src={picture} alt="" width={96} height={96} />
        <h1 className={s.name}>{name}</h1>
        <div className={s.facts}>{facts}</div>
        <div className={s.tags}>
          <TagsList tags={tags} tagsToShow={6} classes={{ tag: s.tag }} />
        </div>
        {about && <div className={s.about}>{about}</div>}
        <div className={s.presses}>{presses}</div>
        {tabs}
      </div>
    </div>
  );
}

export function Body({ main, side }: { main: ReactNode; side: ReactNode }) {
  return (
    <div className={s.body}>
      <div className={s.main}>{main}</div>
      <aside className={s.side}>{side}</aside>
    </div>
  );
}

export function SideCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={s.sideCard} aria-label={title}>
      <h2 className={s.sideTitle}>{title}</h2>
      {children}
    </section>
  );
}

export function SideLines({ lines }: { lines: [string, ReactNode][] }) {
  return (
    <dl className={s.sideLines}>
      {lines.map(([label, value]) => (
        <div key={label} className={s.sideLine}>
          <dt className={s.sideLabel}>{label}</dt>
          <dd className={s.sideValue}>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export const PinIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path
      d="M8 14s4.5-3.9 4.5-7.5a4.5 4.5 0 0 0-9 0C3.5 10.1 8 14 8 14Z"
      stroke="currentColor"
      strokeWidth="1.3"
      strokeLinejoin="round"
    />
    <circle cx="8" cy="6.5" r="1.6" stroke="currentColor" strokeWidth="1.3" />
  </svg>
);

/* ---------------- Member ---------------- */

type MemberTab = 'profile' | 'activity';

export function CenteredMember({ isOwner }: { isOwner: boolean }) {
  const [tab, setTab] = useState<MemberTab>('profile');
  const intro = useRequestIntro();
  const follow = useFollow(MOCK_MEMBER.name);
  const firstName = MOCK_MEMBER.name.split(' ')[0];
  const team = MOCK_MEMBER.teams[0];
  const roles = [
    'Founder',
    ...(MOCK_MEMBER.openToWork ? ['Open to Collaborate'] : []),
    ...(MOCK_MEMBER.teamLead ? ['Team lead'] : []),
  ];
  const handles = Object.keys(HANDLE_FIELD).filter((k) => !!MOCK_MEMBER[HANDLE_FIELD[k]]);

  const presses = isOwner ? (
    <>
      <Button style="border" variant="neutral" size="s" className={s.press}>
        Edit profile
      </Button>
      <Button style="border" variant="neutral" size="s" className={s.press}>
        Edit office hours
      </Button>
    </>
  ) : (
    <>
      {/* The main way in first, Follow after it (2026-12-04, "schedule meeting should go first"). */}
      <button
        type="button"
        className={clsx(office.primaryButton, mp.scheduleBtn, mp.scheduleBtnS, s.press)}
        onClick={() => window.open(MOCK_MEMBER.officeHours, '_blank', 'noopener')}
      >
        <CalendarBlankIcon className={mp.scheduleGlyph} aria-hidden="true" />
        Schedule Meeting
      </button>
      <FollowPill
        following={follow.following}
        onToggle={follow.toggle}
        name={MOCK_MEMBER.name}
        size="s"
        className={s.press}
      />
    </>
  );

  return (
    <div className={s.page}>
      <div className={s.container}>
        <BackButton to="/members" />
        <Hero
          picture={MOCK_MEMBER.profile}
          name={MOCK_MEMBER.name}
          facts={
            <>
              <span>{MOCK_MEMBER.role}</span>
              <span className={s.dot} aria-hidden="true">
                ·
              </span>
              <span className={s.factStrong}>{team.name}</span>
              {MOCK_MEMBER.teams.length > 1 && <span className={s.more}>+{MOCK_MEMBER.teams.length - 1}</span>}
              <span className={s.dot} aria-hidden="true">
                ·
              </span>
              <span className={s.factIcon}>
                <PinIcon />
                {MOCK_MEMBER.locationLabel}
              </span>
            </>
          }
          tags={[...roles, ...MOCK_MEMBER.skills.map((sk) => sk.title)].map((title) => ({ title }))}
          about={MOCK_MEMBER.bio}
          presses={presses}
          tabs={
            <Tabs
              value={tab}
              onValueChange={(v) => setTab(v as MemberTab)}
              tabs={[
                { value: 'profile', label: 'Profile' },
                { value: 'activity', label: 'Activity' },
              ]}
              classes={{ root: s.tabs }}
            />
          }
        />

        <Body
          main={
            tab === 'profile' ? (
              <>
                <TeamsCard />
                <ExperienceCard />
                <ContributionsCard />
                <RepositoriesCard />
              </>
            ) : (
              <>
                <MemberEventsSection viewer={isOwner ? 'owner' : 'member'} firstName={firstName} />
                <MemberActivity />
                <MemberTeamUpdates teams={MOCK_MEMBER.teams} firstName={firstName} />
              </>
            )
          }
          side={
            <>
              {/* The reasons, then the second way in: the intro, bordered
                  under the header's filled Schedule Meeting. */}
              <GetInTouchCard reasons={MAYA_REASONS}>
                {!isOwner && (
                  <IntroPress
                    name={MOCK_MEMBER.name}
                    primary={false}
                    requested={intro.requested(MOCK_MEMBER.id)}
                    onRequest={() => intro.request({ uid: MOCK_MEMBER.id, name: MOCK_MEMBER.name, kind: 'member' })}
                  />
                )}
              </GetInTouchCard>
              <SideCard title="Details">
                {/* Contact Details' links, stacked: Whop's User card. */}
                <div className={clsx(contact.content, s.handles)}>
                  {handles.map((item) => {
                    const handle = (MOCK_MEMBER[HANDLE_FIELD[item]] as string) ?? '';
                    return (
                      <Fragment key={item}>
                        <ProfileSocialLink
                          profile={getProfileFromURL(handle, item)}
                          height={24}
                          width={24}
                          callback={() => {}}
                          type={item}
                          handle={handle}
                          logo={getContactLogoByProvider(item)}
                        />
                      </Fragment>
                    );
                  })}
                </div>
                <hr className={s.rule} />
                <SideLines
                  lines={[
                    ['Location', MOCK_MEMBER.locationLabel],
                    ['Office hours', `${MOCK_MEMBER.scheduleMeetingCount} past bookings`],
                  ]}
                />
              </SideCard>
              <SuggestedRail kind="member" items={SUGGESTED_MEMBERS} />
            </>
          }
        />
      </div>
      {intro.layer}
      {follow.layer}
    </div>
  );
}

/* ---------------- Team ---------------- */

type TeamTab = 'overview' | 'news';
const team = MOCK_TEAM as unknown as ITeam;
const OH_NAMES = new Set(TEAM_OFFICE_HOURS.map((p) => p.name));
const MEMBERS_SHOWN = 3;

export function CenteredTeam() {
  const [tab, setTab] = useState<TeamTab>('overview');
  const [allMembers, setAllMembers] = useState(false);
  const intro = useRequestIntro();
  const teamName = team.name ?? 'this team';
  const teamUid = team.id ?? 'protocol-labs';
  const follow = useFollow(teamName);
  const logo = useDefaultAvatar(teamName);
  const roster = [...MOCK_MEMBERS].sort((a, b) => Number(b.teamLead) - Number(a.teamLead));
  const members = allMembers ? roster : roster.slice(0, MEMBERS_SHOWN);
  const p = MOCK_TEAM.investorProfile;
  const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', notation: 'compact' });

  return (
    <div className={s.page}>
      <div className={s.container}>
        <BackButton to="/prototypes/teams" />
        <Hero
          picture={logo}
          square
          name={teamName}
          facts={
            <>
              <span>Founded {MOCK_TEAM_FACTS.foundedYear}</span>
              <span className={s.dot} aria-hidden="true">
                ·
              </span>
              <span>{MOCK_TEAM_FACTS.teamSize} people</span>
              <span className={s.dot} aria-hidden="true">
                ·
              </span>
              <span className={s.factIcon}>
                <PinIcon />
                {MOCK_TEAM_FACTS.location}
              </span>
            </>
          }
          tags={[{ title: `Stage: ${MOCK_TEAM.fundingStage.title}` }, ...MOCK_TEAM.industryTags]}
          about={MOCK_TEAM.shortDescription}
          presses={
            <>
              {/* The main way in first, as on the member profile. */}
              <RequestIntroButton
                requested={intro.requested(teamUid)}
                onClick={() => intro.request({ uid: teamUid, name: teamName, kind: 'team' })}
                name={teamName}
                size="s"
                className={s.press}
              />
              <FollowPill
                following={follow.following}
                onToggle={follow.toggle}
                name={teamName}
                size="s"
                className={s.press}
              />
            </>
          }
          tabs={
            <Tabs
              value={tab}
              onValueChange={(v) => setTab(v as TeamTab)}
              tabs={[
                { value: 'overview', label: 'Overview' },
                { value: 'news', label: `News (${MOCK_NEWS.length})` },
              ]}
              classes={{ root: s.tabs }}
            />
          }
        />

        <Body
          main={
            tab === 'overview' ? (
              <>
                <DetailsSection>
                  <DetailsSectionHeader title="About" />
                  <DetailsSectionGreyContentContainer>
                    <SafeHtml className={s.aboutLong} html={MOCK_TEAM.longDescription} />
                  </DetailsSectionGreyContentContainer>
                </DetailsSection>
                {/* Office hours stay on the people's rows; the intro is the
                    header's second press, so the card has no intro of its own. */}
                <TeamPeopleCard
                  teamId={team.id ?? ''}
                  teamName={teamName}
                  members={members as unknown as IMember[]}
                  total={roster.length}
                  officeHours={OH_NAMES}
                  size="xs"
                  footer={
                    roster.length > MEMBERS_SHOWN ? (
                      <button type="button" className={s.showAll} onClick={() => setAllMembers((v) => !v)}>
                        {allMembers ? 'Show fewer' : `Show all ${roster.length} members`}
                      </button>
                    ) : undefined
                  }
                />
                <TeamOpenRolesView
                  group={MOCK_TEAM_ROLES}
                  applyClassName={clsx(office.primaryButton, mp.scheduleBtn)}
                />
                <TeamProjectsView team={team} projects={MOCK_PROJECTS} />
                <TeamEventsSection teamName={teamName} />
              </>
            ) : (
              <DetailsSection>
                <DetailsSectionHeader title={`${teamName} News (${MOCK_NEWS.length})`} />
                <div className={s.newsList}>
                  {MOCK_NEWS.map((item) => (
                    <NewsCardView
                      key={item.uid}
                      item={item}
                      flat
                      hideTeam
                      views={NEWS_VIEWS[item.uid] ?? 0}
                      likes={NEWS_LIKES[item.uid] ?? 0}
                      comments={commentCountFor(item.uid)}
                    />
                  ))}
                </div>
              </DetailsSection>
            )
          }
          side={
            <>
              <GetInTouchCard reasons={TEAM_REASONS} />
              <SideCard title="Details">
                <SideLines
                  lines={[
                    [
                      'Focus areas',
                      <TagsList key="f" tags={MOCK_TEAM_FOCUS_AREAS} tagsToShow={4} classes={{ tag: s.tag }} />,
                    ],
                    ['Membership', <TagsList key="m" tags={MOCK_TEAM.membershipSources} classes={{ tag: s.tag }} />],
                    [
                      'Communities',
                      <TagsList key="c" tags={MOCK_TEAM.communityAffiliations} classes={{ tag: s.tag }} />,
                    ],
                  ]}
                />
                {team.isFund && (
                  <>
                    <hr className={s.rule} />
                    <SideLines
                      lines={[
                        ['Typical check', usd.format(+p.typicalCheckSize)],
                        ['Invests in', p.investmentFocus.join(', ')],
                      ]}
                    />
                  </>
                )}
              </SideCard>
              <TeamContactView team={team} />
            </>
          }
        />
      </div>
      {intro.layer}
      {follow.layer}
    </div>
  );
}
