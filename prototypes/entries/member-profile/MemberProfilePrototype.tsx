'use client';

import { Fragment, useEffect, useState, type ReactNode } from 'react';
import clsx from 'clsx';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

import type { IMember } from '@/types/members.types';
import type { IUserInfo } from '@/types/shared.types';

import { BackButton } from '@/components/ui/BackButton';
import { Button } from '@/components/common/Button';
import {
  DetailsSection,
  DetailsSectionHeader,
  DetailsSectionGreyContentContainer,
  NoDataBlock,
} from '@/components/common/profile/DetailsSection';
import { Divider } from '@/components/common/profile/Divider';
import { EditButton } from '@/components/common/profile/EditButton';
import { Badge } from '@/components/common/Badge';
import { CalendarBlankIcon, NotePencilIcon, UsersThreeIcon } from '@/components/icons';
import { TagsList } from '@/components/common/profile/TagsList';
import CustomTooltip from '@/components/ui/Tooltip/Tooltip';

// Import-safe production list components (they render from props — no fetching).
import { TeamsList } from '@/components/page/member-details/TeamsDetails/components/TeamsList';
import { MemberTeamUpdates } from './MemberTeamUpdates';
import { ContributionsList } from '@/components/page/member-details/ContributionsDetails/components/ContributionsList';
import { ExperiencesList } from '@/components/page/member-details/ExperienceDetails/components/ExperienceDetailsView/components/ExperiencesList';
import { ProfileSocialLink } from '@/components/page/member-details/profile-social-link';
import { getProfileFromURL } from '@/utils/common.utils';
import { useIsMobile } from '@/hooks/useIsMobile';
import { getContactLogoByProvider } from '@/utils/profile/getContactLogoByProvider';

// Reuse production page + section styling so the prototype tracks production 1:1.
import page from '@/app/members/[id]/page.module.scss';
import h from '@/components/page/member-details/MemberDetailHeader/MemberDetailHeader.module.scss';
import profile from '@/components/page/member-details/ProfileDetails/ProfileDetails.module.scss';
import office from '@/components/page/member-details/OfficeHoursDetails/components/OfficeHoursView/OfficeHoursView.module.scss';
import contact from '@/components/page/member-details/contact-details/ContactDetails.module.scss';
import repo from '@/components/page/member-details/RepositoriesDetails/components/RepositoriesList/RepositoriesList.module.scss';
import book from '@/components/page/member-details/BookWithOther/BookWithOther.module.scss';

import { MemberActivity } from './MemberActivity';
import { BlueskyRailCard } from './BlueskyRailCard';
import { ACTIVITY_SCENARIOS } from './activityMocks';

import { PlTeamOnlyPill } from '../profile-shared/PlTeamOnlyPill';
import { ActionsAreaCard, ActionsAreaOption, IntroOption } from '../profile-shared/ActionsArea';
import aa from '../profile-shared/ActionsArea.module.scss';
import { SuggestedRail, SUGGESTED_MEMBERS } from '../profile-shared/SuggestedRail';
import { RequestIntroButton } from '../intro-shared/RequestIntroButton';
import { useRequestIntro } from '../intro-shared/useRequestIntro';
import { RequestTimeButton } from '../profile-shared/RequestTime/RequestTimeButton';
import { useRequestTime } from '../profile-shared/RequestTime/useRequestTime';
import { ReceiverPreview } from '../profile-shared/RequestTime/ReceiverPreview';
import { FollowPill } from '../follow-shared/FollowPill';
import { FollowToast } from '../follow-shared/FollowToast';
import { AiSearchView, type AiSearchRequest } from '../ai-search/AiSearchView';
import { AiSearchIcon } from '@/prototypes/components/AiSearchIcon/AiSearchIcon';
import { AskAboutStrip } from '../member-ask-ai/AskAboutStrip';
import { useTagsThatFit } from '../team-profile/TeamDetailsView';
import { buildMemberAiScope } from './aiSearchScope';
import s from './MemberProfile.module.scss';
import {
  MOCK_MEMBER,
  MOCK_EXPERIENCE,
  RELATIONSHIP_SCENARIOS,
  TIER_META,
  totalInteractions,
  type AffinityRelationship,
} from './mocks';

// Cast the mock to the production prop types — the real components read only the
// fields we populate, so this is safe for the prototype.
const member = MOCK_MEMBER as unknown as IMember;
const userInfo = { uid: 'viewer', name: 'Viewer', email: 'viewer@pl.org' } as unknown as IUserInfo;

const SOCIAL_TO_HANDLE_MAP: Record<string, keyof typeof MOCK_MEMBER> = {
  linkedin: 'linkedinHandle',
  github: 'githubHandle',
  twitter: 'twitter',
  email: 'email',
  discord: 'discordHandle',
  telegram: 'telegramHandle',
  bluesky: 'blueskyHandle',
};
const VISIBLE_HANDLES = ['email', 'linkedin', 'telegram', 'twitter', 'bluesky', 'discord', 'github'];

/**
 * The Relationship card's audience, written once so the pill (slate variant)
 * and the banner strip (blue variant) cannot drift apart — they are the same
 * promise in two shapes. Scoped to this page: the shared `PlTeamOnlyPill`
 * default reads "Only visible to you" for the job-board drawer, where the field
 * really is the member's own and no one else reads it.
 */
const PL_TEAM_ONLY = 'PL team only';

type CardAccent = 'slate' | 'blue';

/**
 * The AI door is the header cluster's Ask AI on every entry (2026-09-28).
 * `strip` also puts the scope's questions as chips under the bio — the
 * `member-ask-ai` and `member-follow` entries (Delphi's "Ask me about"
 * block); `header` is the door alone.
 */
export type AskAiPlacement = 'header' | 'strip';

/**
 * Where Ask AI lands. `view`: the AI Search view over the profile (the first
 * take, kept on member-profile and member-follow). `tab`: the AI Search page
 * in a new tab with the person attached as context — how AI Search works
 * since it became a page of its own (`ai-search-page`, /ai-search on
 * develop). The profile stays open behind it.
 */
export type AskAiOpens = 'view' | 'tab';

/** A host's own contact press for the header cluster, drawn in each seat. */
/**
 * Where Follow and the contact press stand (review band "Actions"). Header and
 * Under bio were the first two; 2026-11-19 adds three after a manager's note
 * that a bare "Schedule Meeting" in the header means nothing without the Office
 * Hours card's context:
 *   sections    each press inside the section that explains it: Schedule
 *               Meeting on Office Hours, Request an intro in Contact Details.
 *               Ask AI and Follow stay in the header.
 *   badges      Follow + the contact press as a row under the badges.
 *   badges-bio  the same row, and the bio leaves the header for its own card.
 */
/*   one         LAB-3383 (2026-11-24, the default): no Ask AI on the profile;
 *               Follow (and an admin's Edit) alone in the header; one "Meet
 *               <name>" card under the header holds both flows as separate
 *               options — Office hours (its context: who, what they help
 *               with, past bookings) with Schedule Meeting, and the intro via
 *               the PL team with its one line. Replaces the Office Hours card.
 *               See profile-shared/ActionsArea. */
export type ActionsAt = 'one' | 'header' | 'header-bio' | 'bio' | 'sections' | 'badges' | 'badges-bio';
export const ACTIONS_AT_OPTIONS: [ActionsAt, string][] = [
  ['one', 'One actions area (LAB-3383)'],
  ['header', 'In header'],
  ['header-bio', 'In header + Bio section'],
  ['bio', 'Under bio'],
  ['sections', 'In sections'],
  ['badges', 'Under badges'],
  ['badges-bio', 'Under badges + Bio section'],
];

export type ContactAction = (ctx: { hasOfficeHours: boolean; size: 'xs' | 's'; className?: string }) => ReactNode;

/** The AI Search page prototype, with this profile attached (`?about=member`). */
export function memberAiSearchUrl(question?: string, hasOfficeHours = true): string {
  const params = new URLSearchParams({ about: 'member' });
  if (question) params.set('q', question);
  if (!hasOfficeHours) params.set('oh', '0');
  return `/prototypes/ai-search-page?${params.toString()}`;
}

/** `hideReviewBand` and `isOwner` are for a host with its own switches (profile-simplified). */
export default function MemberProfilePrototype({
  hideReviewBand = false,
  isOwner = false,
}: {
  hideReviewBand?: boolean;
  isOwner?: boolean;
} = {}) {
  return (
    <MemberProfilePage
      askAi="header"
      hideReviewBand={hideReviewBand}
      isOwner={isOwner}
      suggestions={<SuggestedRail kind="member" items={SUGGESTED_MEMBERS} />}
    />
  );
}

/**
 * @param follow  Draw Follow for a person — the team page's own FollowPill,
 *                beside Request an intro under the bio. Following a member
 *                ranks their forum posts and their teams' news first in For
 *                You and the digest (follow-shared `MEMBER_PREFS`).
 *
 * All the profile's actions live in ONE place, the header's action cluster
 * (design standup 2026-09-28, LAB-2659/2660, LinkedIn-style): Ask AI ·
 * Follow (member-follow entry only) · one contact press. The contact press is
 * Schedule Meeting when the member has office hours and Request an intro —
 * the glossy primary — when not; never both, because booking is the intended
 * way in and an intro beside it competes with it. The row under the bio and
 * its intro note are gone. The review band's Office hours switch shows both
 * states.
 */
export function MemberProfilePage({
  askAi,
  follow = false,
  aiOpens = 'view',
  reviewBand,
  hideReviewBand = false,
  isOwner = false,
  eventsSection,
  eventsHigh = false,
  contributionsSection,
  suggestions,
  contactAction,
  scheduleOnCard = false,
  reviewBandExtra,
  groupSessions,
}: {
  askAi: AskAiPlacement;
  follow?: boolean;
  aiOpens?: AskAiOpens;
  /** Replaces this page's review band, and drops the PL-internal rail cards it reviews. */
  reviewBand?: ReactNode;
  /** Draws no review band and leaves the page itself as it is by default. */
  hideReviewBand?: boolean;
  /** The member's own profile: Edit instead of the visitor's actions. */
  isOwner?: boolean;
  /** Events card (`member-events-going`). Production's slot is after Contributions. */
  eventsSection?: ReactNode;
  /** Moves the events card up, under Office Hours. */
  eventsHigh?: boolean;
  /** Past events as their own section (`member-events-going` two-section layout), in production's slot. */
  contributionsSection?: ReactNode;
  /** "You might be interested in" card: in the rail on desktop, at the end of the page below it. */
  suggestions?: ReactNode;
  /** Replaces the header's contact press (Schedule Meeting / Request an intro) — `profile-agent-actions`. */
  contactAction?: ContactAction;
  /** Schedule Meeting back on the Office Hours card, production's place for it. */
  scheduleOnCard?: boolean;
  /** Extra switches appended to this page's own review band. */
  reviewBandExtra?: ReactNode;
  /** `group-office-hours`: one more option in the Meet / Office hours card, after the 1:1 option. */
  groupSessions?: (ctx: { ownView: boolean }) => ReactNode;
}) {
  const showInternalCards = reviewBand === undefined;
  // Reusing interactive production components — gate on a mounted flag so SSR ===
  // first client render and we avoid hydration drift.
  const [mounted, setMounted] = useState(false);
  /* Whether the member has a booking link. Without one production renders
     no Office Hours card for a visitor, so here: no card, no Schedule
     Meeting (the intro stands alone), and the AI scope drops its office
     hours question. A review-band state ("add a state when no office hours
     available") flips it. `?oh=0` opens on No office hours (Request time),
     and the switch keeps the URL in step so the state can be shared. */
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [hasOfficeHours, setHasOfficeHoursState] = useState(() => searchParams?.get('oh') !== '0');
  const setHasOfficeHours = (value: boolean) => {
    setHasOfficeHoursState(value);
    const params = new URLSearchParams(searchParams?.toString() ?? '');
    if (value) params.delete('oh');
    else params.set('oh', '0');
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };
  /* Where Follow and the contact press stand: the header cluster (the Sep 28
     decision, default) or a row under the bio, to compare. */
  /* LAB-3383's "One actions area" is the default here. Hosts that bring their
     own review band or contact press (agent, profile-agent-actions,
     member-events-going) keep the header cluster they were built around. */
  const actionsAt = (reviewBand === undefined && !contactAction ? 'one' : 'header') as ActionsAt;
  /* LAB-3383's open question, as a switch: does Request an intro show when
     the member has office hours? Anuj (2026-11-23): neutral; intro has too
     few clicks to judge (LAB-3296 funnel). Show is today's design-area default
     so both flows can be compared; Hide is the current rule (intro-requests
     spec: one contact button, never both). */
  const [introWithOh, setIntroWithOh] = useState<'show' | 'hide'>('show');
  const oneArea = actionsAt === 'one';
  /* Who is looking. Admin (a directory admin, not this member) keeps every
     visitor action and gains production's Edit at the end of the cluster —
     the team profile's admin row, on a person (2026-11-06). */
  /* Anuj (2026-11-25) on the no-office-hours flow: never both Request an intro and Request time. A visitor
     who may request intros gets the intro; one who can't gets Request time; an admin never gets Request
     time; Maya on her own profile gets neither, only "Add office hours". `?viewer=` picks the seat. */
  const [viewer, setViewerState] = useState<'intro' | 'visitor' | 'admin' | 'self'>(() => {
    const v = searchParams?.get('viewer');
    return v === 'visitor' || v === 'admin' || v === 'self' ? v : 'intro';
  });
  const setViewer = (value: 'intro' | 'visitor' | 'admin' | 'self') => {
    setViewerState(value);
    const params = new URLSearchParams(searchParams?.toString() ?? '');
    if (value === 'intro') params.delete('viewer');
    else params.set('viewer', value);
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };
  const ownView = isOwner || viewer === 'self';
  /* Intro access: a portfolio or PL Infra member (the intro-requests rule), and admins. */
  const canIntro = viewer === 'intro' || viewer === 'admin';
  /* Demo-only: the header's three facts at their worst — a long team name,
     a long role and a long city — to see how the line breaks. */
  const factsLength = 'long' as 'typical' | 'long';
  /* Follow, session-local, with the team page's green receipt. */
  const [following, setFollowing] = useState(false);
  const [followToast, setFollowToast] = useState(false);
  const toggleFollow = () =>
    setFollowing((prev) => {
      const next = !prev;
      setFollowToast(next);
      if (next) setTimeout(() => setFollowToast(false), 4000);
      return next;
    });
  const scenarioKey = RELATIONSHIP_SCENARIOS[0].key;
  const cardAccent: CardAccent = 'slate';
  const activityKey = ACTIVITY_SCENARIOS[0].key;
  /* The viewer is a founder on someone else's page: the header offers an intro
     through the PL team. Shared with the team profile and search, so a request
     sent from any of them reads "Intro requested" here. */
  const intro = useRequestIntro();
  /* LAB-3400: "Request time" when the member has no Office hours link, and
     the review band's look at what the member receives for it. */
  const requestTime = useRequestTime();
  const [receiverOpen, setReceiverOpen] = useState(false);
  /* "Ask AI about Maya": the AI Search view scoped to this profile, the team
     profile's door on a person's page. The scope reads the same fixtures the
     cards draw, and each answer's door scrolls to the card it came from. */
  const [aiOpen, setAiOpen] = useState(false);
  /* A chip in the strip opens the view already answering its question; the
     header link and "Ask your own question" open it idle (request null). */
  const [aiRequest, setAiRequest] = useState<AiSearchRequest | null>(null);
  const openAi = (question?: string) => {
    if (aiOpens === 'tab') {
      window.open(memberAiSearchUrl(question, hasOfficeHours), '_blank');
      return;
    }
    setAiRequest(question ? { question, origin: null, nonce: Date.now() } : null);
    setAiOpen(true);
  };
  const aiScope = buildMemberAiScope({
    member: { ...MOCK_MEMBER, officeHours: hasOfficeHours ? MOCK_MEMBER.officeHours : null },
    experience: MOCK_EXPERIENCE,
    onOpen: (target) =>
      document.getElementById(`member-${target}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
  });

  useEffect(() => setMounted(true), []);

  const scenario = RELATIONSHIP_SCENARIOS.find((sc) => sc.key === scenarioKey) ?? RELATIONSHIP_SCENARIOS[0];
  const activity = ACTIVITY_SCENARIOS.find((sc) => sc.key === activityKey) ?? ACTIVITY_SCENARIOS[0];
  // The card decides for itself whether it has anything to render — posts, the
  // connect prompt, or nothing — so the two mounts below can't disagree.
  const hasBlueskyCard = activity.showsBluesky || (activity.isOwner && activity.notConnected);

  if (!mounted) {
    return <div className={s.pageBackdrop} />;
  }

  return (
    <div className={s.pageBackdrop}>
      {reviewBand !== undefined ? (
        reviewBand
      ) : hideReviewBand ? null : (
        <div className={s.demoSwitch}>
          {/* Review band trimmed 2026-11-25: office hours (with a booking link,
            or without one and Request time instead), the intro beside office
            hours, and who is looking. Everything else is fixed at its default
            (one actions area, first Affinity and Bluesky scenarios, slate
            accent, long facts). */}
          <div className={s.demoSwitchGroup}>
            <span className={s.demoSwitchLabel}>Office hours</span>
            <div className={s.demoSwitchRow}>
              {(
                [
                  [true, 'Has office hours'],
                  [false, 'No office hours (Request time)'],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={label}
                  type="button"
                  className={clsx(s.demoSwitchBtn, { [s.active]: value === hasOfficeHours })}
                  onClick={() => setHasOfficeHours(value)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Only means something while there are office hours and the viewer may request intros. */}
          {oneArea && hasOfficeHours && canIntro && !ownView && (
            <div className={s.demoSwitchGroup}>
              <span className={s.demoSwitchLabel}>Request an intro when office hours exist (open)</span>
              <div className={s.demoSwitchRow}>
                {(
                  [
                    ['show', 'Show'],
                    ['hide', 'Hide'],
                  ] as const
                ).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    className={clsx(s.demoSwitchBtn, { [s.active]: value === introWithOh })}
                    onClick={() => setIntroWithOh(value)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className={s.demoSwitchGroup}>
            <span className={s.demoSwitchLabel}>Viewer</span>
            <div className={s.demoSwitchRow}>
              {(
                [
                  ['intro', 'Visitor, can request intros'],
                  ['visitor', 'Visitor, no intro access'],
                  ['admin', 'Admin'],
                  ['self', 'Maya (own profile)'],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  className={clsx(s.demoSwitchBtn, { [s.active]: value === viewer })}
                  onClick={() => setViewer(value)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {reviewBandExtra}
        </div>
      )}

      <div className={page.memberDetail}>
        <div className={page.container}>
          <div className={page.content}>
            <BackButton to="/members" />
            <div className={page.memberDetail__container}>
              <ProfileHeaderCard
                introRequested={intro.requested(MOCK_MEMBER.id)}
                onRequestIntro={() => intro.request({ uid: MOCK_MEMBER.id, name: MOCK_MEMBER.name, kind: 'member' })}
                /* Every entry: Ask AI is one of the header cluster's actions
                   (2026-09-28, "all profile actions in one place"). The strip
                   entries add the question chips under the bio as content;
                   their "Ask your own question" link went, because the
                   header's Ask AI is that exact door. */
                onAskAi={() => openAi()}
                follow={follow ? { following, onToggle: toggleFollow } : undefined}
                hasOfficeHours={hasOfficeHours}
                contactAction={contactAction}
                actionsAt={actionsAt}
                isAdmin={viewer === 'admin' || ownView}
                isOwner={ownView}
                facts={factsLength === 'long' ? LONG_FACTS : undefined}
                /* LAB-3383: no Ask AI anywhere on the profile in "One actions
                   area" — the ticket's criterion covers the bio too, so the
                   strip goes with the header link. */
                askAbout={
                  askAi === 'strip' && !oneArea ? (
                    <AskAboutStrip
                      firstName={MOCK_MEMBER.name.split(' ')[0]}
                      prompts={aiScope.prompts}
                      onAsk={(q) => openAi(q)}
                    />
                  ) : null
                }
              />
              {/* Inline Affinity copy — only shown below tablet-landscape, where the rail is hidden. */}
              {showInternalCards && (
                <div className={s.affinityMobile}>
                  <AffinityCard relationship={scenario.relationship} empty={scenario.empty} accent={cardAccent} />
                </div>
              )}
              {/* `member-*` ids: where an AI answer's door lands (see aiSearchScope). */}
              {/* Production renders no card for a visitor when there is no
                  booking link (OfficeHoursDetails returns null). */}
              {oneArea && ownView ? (
                /* Her own profile: no Request time, no intro. Only her office hours, or the way to add them. */
                <div id="member-office-hours" className={s.aiAnchor}>
                  <OwnMeetCard hasOfficeHours={hasOfficeHours} extra={groupSessions?.({ ownView: true })} />
                </div>
              ) : oneArea ? (
                /* LAB-3383: the one actions area, in the Office Hours card's
                   slot (first under the header) and replacing it. */
                <div id="member-office-hours" className={s.aiAnchor}>
                  <MeetCard
                    canIntro={canIntro}
                    canRequestTime={viewer !== 'admin'}
                    hasOfficeHours={hasOfficeHours}
                    timeRequested={requestTime.requested(MOCK_MEMBER.id)}
                    onRequestTime={() => requestTime.request({ uid: MOCK_MEMBER.id, name: MOCK_MEMBER.name })}
                    showIntro={canIntro && (!hasOfficeHours || introWithOh === 'show')}
                    introRequested={intro.requested(MOCK_MEMBER.id)}
                    onRequestIntro={() =>
                      intro.request({ uid: MOCK_MEMBER.id, name: MOCK_MEMBER.name, kind: 'member' })
                    }
                    extra={groupSessions?.({ ownView: false })}
                  />
                </div>
              ) : (
                hasOfficeHours && (
                  <div id="member-office-hours" className={s.aiAnchor}>
                    <OfficeHoursCard schedule={scheduleOnCard || actionsAt === 'sections'} />
                  </div>
                )
              )}
              {eventsHigh && eventsSection}
              {/* "In sections" without office hours: the intro sits in Contact
                  Details, under a line saying who makes it. */}
              <ContactCard
                intro={
                  actionsAt === 'sections' && !hasOfficeHours && !isOwner ? (
                    <ContactIntroRow
                      subject={MOCK_MEMBER.name.split(' ')[0]}
                      press={
                        <RequestIntroButton
                          requested={intro.requested(MOCK_MEMBER.id)}
                          onClick={() => intro.request({ uid: MOCK_MEMBER.id, name: MOCK_MEMBER.name, kind: 'member' })}
                          name={MOCK_MEMBER.name}
                          size="xs"
                        />
                      }
                    />
                  ) : null
                }
              />
              {/* Production's slot for this section: after Contact details,
                  before Teams. Reproduced so the rail card is judged against a
                  profile of the length this page actually has. */}
              <MemberActivity />
              {/* Mobile home for the Bluesky card. Below tablet-landscape the
                  rail is hidden, so it falls in here — the same split
                  .affinityMobile and .updatesMobile make. */}
              {hasBlueskyCard && (
                <div className={s.blueskyMobile}>
                  <BlueskyRailCard
                    showsBluesky={activity.showsBluesky}
                    isOwner={activity.isOwner}
                    notConnected={activity.notConnected}
                  />
                </div>
              )}
              <div id="member-teams" className={s.aiAnchor}>
                <TeamsCard />
              </div>
              {/* Below tablet-landscape the rail is hidden, so the updates card
                  falls in here — directly under the teams it describes. */}
              <div className={s.updatesMobile}>
                <MemberTeamUpdates teams={MOCK_MEMBER.teams} firstName={MOCK_MEMBER.name.split(' ')[0]} />
              </div>
              <div id="member-experience" className={s.aiAnchor}>
                <ExperienceCard />
              </div>
              <div id="member-contributions" className={s.aiAnchor}>
                <ContributionsCard />
              </div>
              {!eventsHigh && eventsSection}
              {contributionsSection}
              <div id="member-repositories" className={s.aiAnchor}>
                <RepositoriesCard />
              </div>
              {suggestions && <div className={s.suggestionsMobile}>{suggestions}</div>}
            </div>
          </div>

          {/* Desktop right rail — mirrors the production BookWithOther rail. */}
          <div className={page.desktopOnly}>
            <div style={{ visibility: 'hidden' }}>
              <BackButton to="/members" />
            </div>
            <div className={s.rail}>
              {showInternalCards && (
                <AffinityCard relationship={scenario.relationship} empty={scenario.empty} accent={cardAccent} />
              )}
              {/* Team updates above Bluesky. An earlier pass had these the other
                  way round, on the grounds that a person's own posting is
                  "closer to the person" than their teams' news — a taxonomy
                  argument, which lost to three about the reader:

                  Signal. "Lattice Compute raises $4.2M" is a consequential fact
                  about the person's situation; "spent the week benchmarking" is
                  texture. The updates card is also admitted and capped, where a
                  timeline is unfiltered self-publishing.

                  Fill rate. Every member on a team has updates; Bluesky is
                  opt-in and often absent. A card that disappears for most people
                  should not own the slot that sets the rail's shape.

                  Weight. The Bluesky card carries images and the updates card is
                  text rows, so this order also runs the rail's visual weight
                  downwards instead of pulling the eye past Relationship — which
                  is what an internal reader opened this column for. */}
              <MemberTeamUpdates teams={MOCK_MEMBER.teams} firstName={MOCK_MEMBER.name.split(' ')[0]} />
              {/* Above Bluesky for the fill-rate reason above: this card is on
                  every profile, and Bluesky's images would push it far down. */}
              {suggestions}
              <BlueskyRailCard
                showsBluesky={activity.showsBluesky}
                isOwner={activity.isOwner}
                notConnected={activity.notConnected}
              />
              {showInternalCards && <BookWithOtherCard />}
            </div>
          </div>
        </div>
      </div>
      {intro.layer}
      {requestTime.layer}
      <ReceiverPreview
        open={receiverOpen}
        onClose={() => setReceiverOpen(false)}
        memberName={MOCK_MEMBER.name}
        message={requestTime.requestFor(MOCK_MEMBER.id)?.message}
      />
      {followToast && (
        <FollowToast>
          You&apos;re following <strong>{MOCK_MEMBER.name}</strong> — their posts and their teams&apos; news rank first
          in your feed.
        </FollowToast>
      )}
      {/* The AI Search view, opened by "Ask AI about Maya" with her profile as
          its scope — straight to the full screen, as the team profile does. */}
      <AiSearchView open={aiOpen} onClose={() => setAiOpen(false)} scope={aiScope} request={aiRequest} />
    </div>
  );
}

/* The review band's "Long" facts: real-world worst cases for each slot. */
// Long enough that the one facts line reaches the card's right edge on desktop
// ("not so long but to the end of the white section").
const LONG_FACTS = {
  team: 'Interplanetary Compute Labs',
  role: 'Co-founder & Chief Technology Officer',
  location: 'San Francisco, United States',
};

/* ---------- Profile header (mirrors ProfileDetails + MemberDetailHeader) ---------- */
export function ProfileHeaderCard({
  introRequested,
  onRequestIntro,
  onAskAi,
  askAbout,
  follow,
  hasOfficeHours,
  actionsAt,
  isAdmin = false,
  isOwner = false,
  facts,
  contactAction,
}: {
  contactAction?: ContactAction;
  /** Viewer is a directory admin: production's Edit joins the cluster, last. */
  isAdmin?: boolean;
  /** The member's own page: Edit only, none of a visitor's actions. */
  isOwner?: boolean;
  /** Overrides the mock's team / role / city (the review band's "Long"). */
  facts?: { team: string; role: string; location: string };
  /** Review band "Actions": where Follow and the contact press stand (see `ActionsAt`). */
  actionsAt: ActionsAt;
  introRequested: boolean;
  onRequestIntro: () => void;
  /** Without a booking link there is no Schedule Meeting; the intro stands alone. */
  hasOfficeHours: boolean;
  /** The header cluster's Ask AI — every entry. */
  onAskAi: () => void;
  /** Follow, in the header cluster; absent on the entries without it. */
  follow?: { following: boolean; onToggle: () => void };
  /** The strip entries' "Ask AI about <name>" question chips, under the bio. */
  askAbout?: ReactNode;
}) {
  const isMobile = useIsMobile();
  /* What stays in the header: everything; everything but the contact press
     (it went to its section); or Ask AI alone (the presses are in a row). */
  const headerPart: 'all' | 'noContact' | 'askAi' | 'follow' =
    actionsAt === 'one'
      ? 'follow'
      : actionsAt === 'header' || actionsAt === 'header-bio'
        ? 'all'
        : actionsAt === 'sections'
          ? 'noContact'
          : 'askAi';
  const actionsUnderBio = actionsAt === 'bio';
  const underBadges = actionsAt === 'badges' || actionsAt === 'badges-bio';
  const bioApart = actionsAt === 'badges-bio' || actionsAt === 'header-bio';
  /* The role badges, then the skills. In the "Under badges" states the line
     shows `tagsFit.shown` of them in that order and the rest go to "+n". */
  const roles = [
    'Founder',
    ...(MOCK_MEMBER.openToWork ? ['Open to Collaborate'] : []),
  ];
  const tagsFit = useTagsThatFit(roles.length + MOCK_MEMBER.skills.length);
  const shownRoles = underBadges ? roles.slice(0, tagsFit.shown) : roles;
  const hiddenRoles = underBadges ? roles.slice(tagsFit.shown) : [];
  const teamName = facts?.team ?? MOCK_MEMBER.teams[0].name;
  const roleLabel = facts?.role ?? MOCK_MEMBER.role;
  const locationLabel = facts?.location ?? MOCK_MEMBER.locationLabel;
  // Prototype-only: production opens the edit form.
  const [editToast, setEditToast] = useState(false);
  const onEdit = isAdmin
    ? () => {
        setEditToast(true);
        setTimeout(() => setEditToast(false), 3000);
      }
    : undefined;
  return (
    <>
      <div className={clsx(profile.root, s.card)}>
        {editToast && <FollowToast>Production opens the profile edit form here.</FollowToast>}
        {/* Phone: Edit goes to the card's top-right corner, icon-only, level
          with the name ("Put edit on top in the mobile view") — the team
          profile's phone corner for Edit / Delete. */}
        {onEdit && (
          <span className={s.mEditCorner}>
            <EditButton onClick={onEdit} />
          </span>
        )}
        {/* Phone (the mock's layout): a 72px picture beside the name with role,
          team and city stacked under it; the intro as a full-width row; the
          tags; a hairline; the bio. The `m*` classes are the phone overrides
          on production's header grid — see MemberProfile.module.scss. */}
        <div className={clsx(h.header, s.mHeader)}>
          <div className={h.headerProfile}>
            <img className={clsx(h.headerProfileImg, s.mAvatar)} src={MOCK_MEMBER.profile} alt={MOCK_MEMBER.name} />
          </div>

          {/* Tablet up: the name shares a row with the action cluster and the
            facts line sits under the name only, wrapping short of the cluster
            (`.detailsWide`) — "this line should be wrapped", 2026-11-17, which
            replaces 2026-11-06's "to the end of the white section". */}
          <div className={clsx(h.headerDetails, s.mDetails, s.detailsWide)}>
            <div className={s.factsWrap}>
              <div className={h.specificsHdr}>
                <CustomTooltip
                  trigger={<h1 className={clsx(h.specificsName, s.mName)}>{MOCK_MEMBER.name}</h1>}
                  content={MOCK_MEMBER.name}
                />
              </div>
              {/* Production's current markup (MemberDetailHeader, 2026-11): a
                wrapping list whose items each draw the divider before them, so
                a wrapped line never starts or ends on one. The old
                `.divider` / `.desktopOnly` classes are gone from production. */}
              <div className={clsx(h.roleAndLocation, s.factsFull)}>
                <div className={clsx(h.metaList, s.mRole)}>
                  <div className={clsx(h.metaItem, h.teams)}>
                    <p className={h.teamsName} title={teamName}>
                      {teamName}
                    </p>
                    {MOCK_MEMBER.teams.length > 1 && (
                      <button onClick={(e) => e.preventDefault()} className={h.moreTeamsButton}>
                        +{MOCK_MEMBER.teams.length - 1}
                      </button>
                    )}
                  </div>
                  {/* Phone stacks these and puts the role first: it is the headline
                    fact about a person, the team is where they do it. */}
                  <div className={clsx(h.metaItem, s.mRoleFirst)}>
                    <p className={h.role}>{roleLabel}</p>
                  </div>
                  <div className={h.metaItem}>
                    <div className={h.location}>
                      <LocationIcon />
                      <p className={h.locationName}>{locationLabel}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            {/* THE HEADER ACTION CLUSTER — every action on this person in one
              place, LinkedIn-style (design standup 2026-09-28). Production's
              header keeps its one action here, as `.headerDetails`' second
              child (Edit, for the owner); the team profile keeps Ask AI and
              Follow in the same corner. Order: Ask AI (a text action — it
              reads the profile), Follow (bordered grey — a relationship), then
              the ONE contact press in the corner, because the filled press
              keeps the corner (lesson 25). Never Schedule Meeting and Request
              an intro together: office hours → Schedule Meeting; none → the
              intro, as the glossy primary. */}
            <div className={clsx(s.headerActions, s.fromTablet)}>
              <ProfileActions
                onAskAi={onAskAi}
                follow={follow}
                hasOfficeHours={hasOfficeHours}
                contactAction={contactAction}
                introRequested={introRequested}
                onRequestIntro={onRequestIntro}
                size="xs"
                part={headerPart}
                onEdit={onEdit}
                ownerView={isOwner}
              />
            </div>
          </div>

          {/* Phone: the same cluster, on its own lines between the facts and the
            tags — a control beside a 20px name has nowhere to stand at 390px.
            The Ask AI badge first at its own width, then the presses full
            width (the team profile's phone header, same order). */}
          {/* "One actions area": only Follow is left for this row, so with
              no Follow there is no row (an admin's Edit is in the corner). */}
          {!isOwner && (headerPart !== 'follow' || follow) && (
            <div className={s.introMobileRow}>
              <ProfileActions
                onAskAi={onAskAi}
                follow={follow}
                hasOfficeHours={hasOfficeHours}
                contactAction={contactAction}
                introRequested={introRequested}
                onRequestIntro={onRequestIntro}
                size="s"
                part={headerPart}
              />
            </div>
          )}

          {/* The tags wrap short of the corner press only while it is there. */}
          {/* "Under badges" states: the tags start at the card's left edge
              (under the avatar, not the name) and keep to one line. What
              doesn't fit folds into TagsList's "+n" (measured, the team
              header's `useTagsThatFit`): skills first, then the role badges
              from the end, so on a phone the "+n" never falls off the line. */}
          <div
            ref={underBadges ? tagsFit.ref : undefined}
            /* Every state: the tags start at the card's left edge, under the
               photo (2026-11-23, "Align all badges to the very left, just
               under the photo") — production starts them under the name. */
            className={clsx(h.tags, s.mTags, s.fullRow, underBadges && s.tagsOneLine)}
          >
            {shownRoles.map((role) =>
              role === 'Founder' ? (
                <span key={role} className={s.founderTag}>
                  {role}
                </span>
              ) : (
                <div key={role} className={h.funds}>
                  <span className={h.fundsLabel}>{role}</span>
                </div>
              ),
            )}
            {/* Phone shows two skills and "+n" (the teams list's own phone count);
              five 80px-capped chips would be three lines of cut words. */}
            <TagsList
              tags={[...hiddenRoles, ...MOCK_MEMBER.skills.map((sk) => sk.title)].map((title) => ({ title }))}
              tagsToShow={underBadges ? Math.max(0, tagsFit.shown - roles.length) : isMobile ? 2 : 5}
              classes={{
                tag: clsx(s.skillTag, underBadges && s.skillTagFull),
                root: underBadges ? s.tagsNoWrap : undefined,
              }}
            />
          </div>

          {/* Review band "Under badges": Follow and the contact press as a row
              under the tags, ahead of the bio (or closing the card when the
              bio has a card of its own). It takes production's `.tags` grid
              placement, so it starts where the badges start at every width.
              Ask AI stays in the header corner. */}
          {underBadges && !isOwner && (
            <div className={clsx(h.tags, s.fullRow, s.bioActions, s.badgeActions, bioApart && s.badgeActionsLast)}>
              <ProfileActions
                onAskAi={onAskAi}
                follow={follow}
                hasOfficeHours={hasOfficeHours}
                contactAction={contactAction}
                introRequested={introRequested}
                onRequestIntro={onRequestIntro}
                size={isMobile ? 's' : 'xs'}
                part="presses"
              />
            </div>
          )}
        </div>

        {!bioApart && (
          <div className={clsx(profile.bioContainer, s.mBio, s.bioCloser)}>
            <div className={s.bioLabel}>Bio</div>
            {/* The description in the grey inset every other section's content
            sits in ("Bio description should be in grey box"). */}
            <DetailsSectionGreyContentContainer>
              <div className={s.bio}>{MOCK_MEMBER.bio}</div>
            </DetailsSectionGreyContentContainer>
            {/* The row of presses under the bio and its one-line intro note
            ("Request an intro — the PL team makes the introduction.") went
            into the header cluster above (2026-09-28). The note did not come
            with it: a header cluster carries no captions (LinkedIn's doesn't,
            and a caption under the corner press would stand under a different
            button on every seat), and the one fact it held — the PL team
            makes the intro — is the modal's first sentence, one press away
            and before anything is sent. The strip entries keep the question
            chips here, as content. */}
            {/* Review band "Actions → Under bio": Follow and the contact press
            come back here as a row under the bio (Ask AI stays in the
            header), to compare against the header cluster. */}
            {actionsUnderBio && (
              <div className={s.bioActions}>
                <ProfileActions
                  onAskAi={onAskAi}
                  follow={follow}
                  hasOfficeHours={hasOfficeHours}
                  contactAction={contactAction}
                  introRequested={introRequested}
                  onRequestIntro={onRequestIntro}
                  size={isMobile ? 's' : 'xs'}
                  part="presses"
                />
              </div>
            )}
            {askAbout}
          </div>
        )}
      </div>
      {bioApart && (
        /* "Bio section": the bio leaves the header for a card of its own,
         titled like every other section, so the header ends on its actions. */
        <DetailsSection classes={{ root: s.card }}>
          <DetailsSectionHeader title="Bio" />
          <DetailsSectionGreyContentContainer>
            <div className={s.bio}>{MOCK_MEMBER.bio}</div>
          </DetailsSectionGreyContentContainer>
          {askAbout}
        </DetailsSection>
      )}
    </>
  );
}

/**
 * The header's action cluster, drawn once for both seats: the corner from
 * tablet up (`xs`, one row, the contact press last so the filled button keeps
 * the corner) and the phone's lines under the facts (`s`, stacked — see
 * `.introMobileRow`). One contact press, chosen by office hours:
 * Schedule Meeting when the member has a booking link, Request an intro
 * (glossy primary) when not. Follow sits between, flat and grey.
 */
function ProfileActions({
  onAskAi,
  follow,
  hasOfficeHours,
  introRequested,
  onRequestIntro,
  size,
  part = 'all',
  onEdit,
  ownerView = false,
  contactAction,
}: {
  contactAction?: ContactAction;
  /** Admin only: production's EditButton, last in the cluster (the team
      admin row's Edit). On a phone it shares the Ask AI badge's line. */
  onEdit?: () => void;
  /** Their own profile: Edit alone. */
  ownerView?: boolean;
  onAskAi: () => void;
  follow?: { following: boolean; onToggle: () => void };
  hasOfficeHours: boolean;
  introRequested: boolean;
  onRequestIntro: () => void;
  size: 'xs' | 's';
  /** The review band's "Actions" states split the cluster: Ask AI stays
      in the header (`askAi`) while Follow and the contact press go to a row
      (`presses`); "In sections" keeps all but the contact press (`noContact`). */
  part?: 'all' | 'askAi' | 'presses' | 'noContact' | 'follow';
}) {
  const phone = size === 's';
  /* Phone: a bordered button at the presses' height, left of the contact
     press on ONE row (LinkedIn's main + secondary row; 2026-11-06, option 1)
     — it was a 26px badge on a line of its own. */
  const askAi = (
    <AskAiButton onClick={onAskAi} iconSize={phone ? 14 : 18} className={phone ? s.askAiSplit : undefined} />
  );
  /* Wrapped: the cluster aligns to the top and EditButton is a 20px text
     action, so it rode above the 34px presses' centre ("Center edit"). The
     cell takes the presses' height, as Ask AI does with its min-height. */
  const edit = onEdit ? (
    <span className={s.editCell}>
      <EditButton onClick={onEdit} />
    </span>
  ) : null;
  if (ownerView) return edit;
  // Phone passes no `onEdit`: there Edit sits in the card's corner (`.mEditCorner`).
  /* LAB-3383 "One actions area": the header keeps Follow (a relationship,
     not a way to reach them) and an admin's Edit; no Ask AI, and the contact
     presses live in the Meet card. */
  if (part === 'follow')
    return (
      <>
        {follow && (
          <FollowPill
            following={follow.following}
            onToggle={follow.onToggle}
            name={MOCK_MEMBER.name}
            size={size}
            className={clsx(s.followFlat, phone && s.rowPressFull)}
          />
        )}
        {!phone && edit}
      </>
    );
  if (part === 'askAi')
    return (
      <>
        {askAi}
        {edit}
      </>
    );
  return (
    <>
      {(part === 'all' || part === 'noContact') && askAi}
      {follow && (
        <FollowPill
          following={follow.following}
          onToggle={follow.onToggle}
          name={MOCK_MEMBER.name}
          size={size}
          className={clsx(s.followFlat, phone && s.rowPressFull)}
        />
      )}
      {/* On the phone's stack the contact press leads (`.contactFirst`):
          the primary opens a column, as the corner closes a row. */}
      {/* Under the bio the row is left-aligned, so the primary leads there
          too (`.pressFirst`): it opens the row instead of closing it. */}
      {part === 'noContact' ? null : contactAction ? (
        contactAction({
          hasOfficeHours,
          size,
          className: phone ? clsx(s.rowPressFull, s.contactFirst) : part === 'presses' ? s.pressFirst : undefined,
        })
      ) : hasOfficeHours ? (
        <ScheduleMeetingButton
          size={size}
          className={phone ? clsx(s.rowPressFull, s.contactFirst) : part === 'presses' ? s.pressFirst : undefined}
        />
      ) : (
        <RequestIntroButton
          requested={introRequested}
          onClick={onRequestIntro}
          name={MOCK_MEMBER.name}
          size={size}
          className={phone ? clsx(s.rowPressFull, s.contactFirst) : part === 'presses' ? s.pressFirst : undefined}
        />
      )}
      {/* Edit closes the header row, after the contact press — the team
          admin's Ask AI · Follow · contact · Edit order. */}
      {(part === 'all' || part === 'noContact') && !phone && edit}
    </>
  );
}

/**
 * "In sections", no office hours: the intro inside Contact Details, under a
 * line that says what it is — the context a bare header press lacked.
 */
function ContactIntroRow({ subject, press }: { subject: string; press: ReactNode }) {
  return (
    <div className={s.contactIntro}>
      <p className={s.contactIntroText}>Don&apos;t know {subject}? The PL team can introduce you.</p>
      {press}
    </div>
  );
}

/**
 * Schedule Meeting, in the header's action cluster. Production's press lives
 * on the Office Hours card as its glossy `primaryButton`; here it keeps that
 * class at the cluster's size. It takes turns with Request an intro in one
 * slot (intro-shared's `.primary` carries the same reset values), so the
 * cluster measures the same in both states. The press is production's: the
 * member's booking link, in a new tab.
 */
function ScheduleMeetingButton({ size, className }: { size: 'xs' | 's'; className?: string }) {
  return (
    /* Production's own button, by class: OfficeHoursView's glossy
       `primaryButton` (brand fill, three inset/drop token shadows, hairline
       border, 14/20 500 label, no icon). It was the flat DS `Button` with a
       calendar glyph first — "Make schedule meeting button with the same
       style as we have on production". The class carries card-layout values
       (100% width, auto margin, a grid area) that `.scheduleBtn` resets for
       the header cluster, and takes the cluster's height (see the stylesheet). */
    <button
      type="button"
      className={clsx(office.primaryButton, s.scheduleBtn, size === 's' && s.scheduleBtnS, className)}
      onClick={() => window.open(MOCK_MEMBER.officeHours, '_blank', 'noopener')}
    >
      {/* The DS calendar glyph ("add calendar icon"). */}
      <CalendarBlankIcon className={s.scheduleGlyph} aria-hidden="true" />
      Schedule Meeting
    </button>
  );
}

/**
 * "Ask AI about Maya" — the team profile's `askAiButton`, on a person. No fill,
 * no outline: the exact `Button` HeaderActionBtn renders for Edit, rendered
 * directly only because that wrapper drops `aria-label`. The gradient glyph is
 * what tells it from Edit.
 */
// `iconSize`: 18 on desktop, 12 in the phone badge. `AiSearchIcon` sizes
// itself inline, so CSS cannot resize it — each seat passes it.
function AskAiButton({
  onClick,
  iconSize = 18,
  className,
}: {
  onClick: () => void;
  iconSize?: number;
  className?: string;
}) {
  return (
    <Button
      style="link"
      variant="primary"
      underline={false}
      className={clsx(s.askAiBtn, className)}
      aria-label={`Ask AI about ${MOCK_MEMBER.name}`}
      onClick={onClick}
    >
      <AiSearchIcon size={iconSize} />
      <span>Ask AI</span>
    </Button>
  );
}

/* ---------- Office Hours (production's OfficeHoursView, with the facts the mock asked for) ---------- */
/**
 * Production's card, carrying more: the same `DetailsSection` header with the
 * DS `Badge` (success) "Open" in its action slot, the same grey
 * `officeHoursSection`, the same one-line description, and the same
 * label-led rows (`keywordsLabel` + `badge` tags) — with one more row of
 * label:value facts in front of the tag rows: session length, format,
 * availability, past bookings. Every class is OfficeHoursView's own.
 *
 * A first pass drew the user's mock literally — an initials disc, a masthead,
 * a four-cell facts grid with hairlines, uppercase group labels, white chips
 * on a grey band — in ~200 lines of new SCSS. "Simplify it, use our existing
 * components only." The facts survived; the chrome that carried them did not
 * (design-thinking lesson 2: the shell is the cheapest half of a pattern, and
 * lesson 12's ninth: fill only the slots this object has content for).
 *
 * Where the facts come from: the session length is read off the booking
 * link's own slug (cal.com/<user>/15min); the format is what that link books;
 * past bookings is production's `scheduleMeetingCount`. Availability has no
 * field in the product — the calendar owns it — so it is mocked and marked in
 * `mocks.ts`. Open = the member has a booking link; without one there is no
 * card.
 */
function OfficeHoursCard({ schedule = false }: { schedule?: boolean }) {
  /* Production's card (DetailsSection + its header, no badge) with the body
     in the same grey inset container the Contact, Teams and Experience cards
     use ("put them partially on the grey background as the rest of the
     sections"), not bleeding to the card's edges. Inside: the lede, one fact
     — Past bookings; session length, format and availability were drawn
     first and cut, which also retires the two mocked fields — then the two
     columns of DS tags under uppercase labels. */
  return (
    <DetailsSection classes={{ root: s.card }}>
      <div className={office.root}>
        <DetailsSectionHeader title="Office Hours" />
        <DetailsSectionGreyContentContainer>
          <div className={s.ohBody}>
            {schedule ? (
              /* Production's row: the description, Schedule Meeting on its
                 right (`officeHoursSection` + `primaryButtonWrapper`). */
              <div className={s.ohLedeRow}>
                <p className={s.ohLede}>Short 1:1 calls with {MOCK_MEMBER.name} — no introduction needed.</p>
                <button
                  type="button"
                  className={clsx(office.primaryButton, s.ohSchedule)}
                  onClick={() => window.open(MOCK_MEMBER.officeHours, '_blank', 'noopener')}
                >
                  Schedule Meeting
                </button>
              </div>
            ) : (
              <p className={s.ohLede}>Short 1:1 calls with {MOCK_MEMBER.name} — no introduction needed.</p>
            )}
            <div className={s.ohFact}>
              <span className={s.ohFactLabel}>Past bookings</span>
              <span className={s.ohFactValue}>{MOCK_MEMBER.scheduleMeetingCount}</span>
            </div>
            <div className={s.ohGroups}>
              {(
                [
                  ['Interested in', MOCK_MEMBER.ohInterest],
                  ['Can help with', MOCK_MEMBER.ohHelpWith],
                ] as const
              ).map(([label, items]) => (
                <div key={label} className={s.ohGroup}>
                  <p className={s.ohGroupLabel}>{label}</p>
                  <ul className={s.ohChips}>
                    {/* The DS tag — production's own `badge` class for these
                      very topics — not the mock's white bordered chip ("Make
                      badges in the same style we had in DS"). */}
                    {items.map((item) => (
                      <li key={item} className={office.badge}>
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </DetailsSectionGreyContentContainer>
      </div>
    </DetailsSection>
  );
}

/* ---------- LAB-3383: the one actions area ("Meet Maya") ---------- */
/**
 * Both ways to reach the member, as two options in one card under the header
 * (profile-shared/ActionsArea). Office hours carries the Office Hours card's
 * whole body — the lede, past bookings, Interested in / Can help with — with
 * Schedule Meeting on the lede's right, production's own row. The intro
 * option is the line the "In sections" state already used ("Don't know
 * Maya? The PL team can introduce you.") with its press.
 *
 * Title "Meet <first name>": one name for both flows. "Office Hours" names
 * only one of them, and "Contact" is the Contact Details card below.
 */
export function MeetCard({
  canIntro,
  canRequestTime,
  hasOfficeHours,
  timeRequested,
  onRequestTime,
  showIntro,
  introRequested,
  onRequestIntro,
  extra,
}: {
  /** The viewer may request intros (portfolio / PL Infra members, admins). */
  canIntro: boolean;
  /** Admins never ask a member for time. */
  canRequestTime: boolean;
  hasOfficeHours: boolean;
  timeRequested: boolean;
  onRequestTime: () => void;
  showIntro: boolean;
  introRequested: boolean;
  onRequestIntro: () => void;
  /** More options after the 1:1 one (group-office-hours' Group sessions). */
  extra?: ReactNode;
}) {
  const isMobile = useIsMobile();
  const size = isMobile ? 's' : 'xs';
  const first = MOCK_MEMBER.name.split(' ')[0];
  return (
    <ActionsAreaCard title={`Meet ${first}`} rootClassName={s.card}>
      {hasOfficeHours && (
        <ActionsAreaOption
          title="Office hours"
          lede={<>Short 1:1 calls with {MOCK_MEMBER.name} — no introduction needed.</>}
          press={<ScheduleMeetingButton size={size} className={s.meetSchedule} />}
        >
          <div className={s.ohFact}>
            <span className={s.ohFactLabel}>Past bookings</span>
            <span className={s.ohFactValue}>{MOCK_MEMBER.scheduleMeetingCount}</span>
          </div>
          <div className={s.ohGroups}>
            {(
              [
                ['Interested in', MOCK_MEMBER.ohInterest],
                ['Can help with', MOCK_MEMBER.ohHelpWith],
              ] as const
            ).map(([label, items]) => (
              <div key={label} className={s.ohGroup}>
                <p className={s.ohGroupLabel}>{label}</p>
                <ul className={s.ohChips}>
                  {items.map((item) => (
                    <li key={item} className={office.badge}>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </ActionsAreaOption>
      )}
      {/* LAB-3400: no booking link, but the option stays — same title, same
          seat, the glossy press asks for time instead of booking it. The
          intro below drops to the bordered secondary, so the card keeps one
          fill. */}
      {/* No booking link: Request time only for a viewer who can't request an intro (never both), and
          never for an admin. */}
      {!hasOfficeHours && !canIntro && canRequestTime && (
        <ActionsAreaOption
          title="Office hours"
          lede={
            timeRequested ? (
              <>We emailed {first} your request. They&apos;ll reply to you directly.</>
            ) : (
              <>
                {first} hasn&apos;t set up office hours yet. Ask for a time, and we&apos;ll email {first} your note.
              </>
            )
          }
          press={
            <RequestTimeButton
              requested={timeRequested}
              onClick={onRequestTime}
              name={MOCK_MEMBER.name}
              size={size}
              className={s.meetSchedule}
            />
          }
        />
      )}
      {extra}
      {showIntro && (
        <IntroOption
          lede={
            hasOfficeHours ? (
              /* Anuj (2026-11-25): steer people to office hours when there are some. */
              <>
                Don&apos;t know {first}? Request the PL team to make an introduction.
                <br />
                Booking an office hours slot is faster than waiting for an intro.
              </>
            ) : (
              <>Don&apos;t know {first}? Request the PL team to make an introduction.</>
            )
          }
          name={MOCK_MEMBER.name}
          requested={introRequested}
          onRequest={onRequestIntro}
          primary={!hasOfficeHours}
          size={size}
        />
      )}
    </ActionsAreaCard>
  );
}

/**
 * Maya on her own profile (Anuj, 2026-11-25): she can't book or ask herself, so the card holds only her
 * office hours, or the way to add them.
 */
export function OwnMeetCard({ hasOfficeHours, extra }: { hasOfficeHours: boolean; extra?: ReactNode }) {
  const isMobile = useIsMobile();
  const size = isMobile ? 's' : 'xs';
  return (
    <ActionsAreaCard title="Office hours" rootClassName={s.card}>
      <ActionsAreaOption
        title={hasOfficeHours ? 'Your office hours are on' : 'Add office hours'}
        lede={
          hasOfficeHours ? (
            <>Members can book short calls with you, with no introduction needed.</>
          ) : (
            <>Let members book short calls with you. Without them, people can only ask the PL team for an intro.</>
          )
        }
        press={
          <Button style="border" variant="neutral" size={size} className={aa.secondaryPress} onClick={() => undefined}>
            {hasOfficeHours ? (
              <NotePencilIcon className={aa.pressGlyph} aria-hidden="true" />
            ) : (
              <CalendarBlankIcon className={aa.pressGlyph} aria-hidden="true" />
            )}
            <span>{hasOfficeHours ? 'Edit office hours' : 'Add office hours'}</span>
          </Button>
        }
      />
      {extra}
    </ActionsAreaCard>
  );
}

/* ---------- Contact details (copy-simplified, unlocked viewer state) ---------- */
function ContactCard({ intro }: { intro?: ReactNode }) {
  return (
    <DetailsSection classes={{ root: s.card }}>
      {/* Anchor target for the Activity section's owner note — the Bluesky
          handle and its visibility both live in this section. */}
      <div id="contact-details" className={contact.contentRoot}>
        <DetailsSectionHeader title="Contact Details" />
        <div className={contact.container}>
          <div className={contact.social}>
            <div className={contact.top}>
              <div className={contact.content}>
                {VISIBLE_HANDLES.map((item, i, arr) => {
                  const handle = (MOCK_MEMBER[SOCIAL_TO_HANDLE_MAP[item]] as string) ?? '';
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
                      {i === arr.length - 1 ? null : <Divider />}
                    </Fragment>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
        {intro}
      </div>
    </DetailsSection>
  );
}

/* ---------- Teams ---------- */
export function TeamsCard() {
  return (
    <DetailsSection classes={{ root: s.card }}>
      <DetailsSectionHeader title={`Teams (${MOCK_MEMBER.teams.length})`} />
      {/* Production's list, unmodified: the per-row "N updates" badge came out
          when the rail card arrived — one page saying the same thing twice, and
          the card says it better (headlines, not a counter). */}
      <TeamsList member={member} userInfo={userInfo} isEditable={false} onEdit={() => {}} />
    </DetailsSection>
  );
}

/* ---------- Experience ---------- */
export function ExperienceCard() {
  return (
    <DetailsSection classes={{ root: s.card }}>
      <DetailsSectionHeader title={`Experience (${MOCK_EXPERIENCE.length})`} />
      <ExperiencesList
        data={MOCK_EXPERIENCE}
        member={member}
        userInfo={userInfo}
        isEditable={false}
        isLoading={false}
        onEdit={() => {}}
      />
    </DetailsSection>
  );
}

/* ---------- Project contributions ---------- */
export function ContributionsCard() {
  return (
    <DetailsSection classes={{ root: s.card }}>
      <ContributionsList member={member} userInfo={userInfo} isEditable={false} onAdd={() => {}} onEdit={() => {}} />
    </DetailsSection>
  );
}

/* ---------- Repositories (copy-simplified from RepositoriesList) ---------- */
export function RepositoriesCard() {
  const repos = MOCK_MEMBER.repositories;
  return (
    <DetailsSection classes={{ root: s.card }}>
      <DetailsSectionHeader title="Repositories">
        <a
          href={`https://github.com/${MOCK_MEMBER.githubHandle}`}
          target="_blank"
          rel="noreferrer"
          className={repo.profileLink}
        >
          <img src="/icons/contact/github-contact-logo.svg" alt="GitHub" height={24} width={24} />
          Github Profile
          <RepoLinkIcon />
        </a>
      </DetailsSectionHeader>
      <div className={repo.root}>
        <ul className={repo.list}>
          {repos.map((item) => (
            <li key={item.url} className={repo.expItem}>
              <RepoIcon />
              <div className={repo.details}>
                <div className={repo.row}>
                  <div className={repo.primaryLabel}>{item.name}</div>
                </div>
                <div className={repo.row}>
                  <div className={repo.secondaryLabel}>{item.description}</div>
                </div>
              </div>
              <a href={item.url} target="_blank" rel="noreferrer" className={repo.link}>
                <RepoLinkIcon />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </DetailsSection>
  );
}

/* ---------- Schedule rail card (copy-simplified from prod BookWithOther) ---------- */
function BookWithOtherCard() {
  return (
    <div className={book.root}>
      <div className={book.header}>{MOCK_MEMBER.name} doesn&apos;t have their schedule available right now</div>
      <div className={book.body}>You can book office hours with other members who are available.</div>
      <a className={book.button} href="/members?hasOfficeHours=true">
        See 248 members open to connect
      </a>
    </div>
  );
}

/* ---------- Affinity / relationship intelligence card ---------- */
function AffinityCard({
  relationship,
  empty,
  accent,
}: {
  relationship: AffinityRelationship;
  empty?: boolean;
  accent: CardAccent;
}) {
  const { owner, lastContact, tier, windowMonths, months } = relationship;
  const meta = TIER_META[tier];
  const total = totalInteractions(months);
  const isBlue = accent === 'blue';
  // Slate is the neutral "backstage" identity; blue is the brand-accent variant.
  const circleClass = clsx(s.circleIcon, { [s.circleIconSlate]: !isBlue, [s.circleIconMuted]: empty });

  // Field values, shared between the slate (icon-row) and blue (Investor-Details
  // grouped-container) layouts.
  const ownerValue = empty ? (
    <NoDataBlock>Not assigned</NoDataBlock>
  ) : (
    <span className={s.ownerName}>{owner.name}</span>
  );
  const contactValue = empty ? (
    <NoDataBlock>No contact logged yet</NoDataBlock>
  ) : (
    <div className={s.contactBody}>
      <span className={s.contactWhenPrimary}>{lastContact.date}</span>
      <span className={s.contactSummary}>{lastContact.summary}</span>
    </div>
  );
  const freqValue = empty ? (
    <NoDataBlock>No interactions logged yet</NoDataBlock>
  ) : (
    <div className={s.freqHeader}>
      <Badge variant={meta.variant}>{meta.label}</Badge>
      <span className={s.freqCount}>
        <strong>{total}</strong> {total === 1 ? 'touchpoint' : 'touchpoints'} in the last {windowMonths} months
      </span>
    </div>
  );

  // The same icon-row blocks serve both variants; on slate the grey block fill
  // is stripped (scoped in SCSS), on blue it stays — grey blocks on white body,
  // like the production RelationshipDetails card.
  const blocks = (
    <div className={s.blocks}>
      {/* Relationship owner */}
      <DetailsSectionGreyContentContainer className={clsx(s.block, s.blockWithIcon)}>
        <span className={circleClass}>
          <UsersThreeIcon />
        </span>
        <div className={s.blockBody}>
          <span className={s.blockLabel}>Relationship owner</span>
          {ownerValue}
        </div>
      </DetailsSectionGreyContentContainer>

      {/* Last contact */}
      <DetailsSectionGreyContentContainer className={clsx(s.block, s.blockWithIcon)}>
        <span className={circleClass}>
          <CalendarBlankIcon />
        </span>
        <div className={s.blockBody}>
          <span className={s.blockLabel}>Last contact</span>
          {contactValue}
        </div>
      </DetailsSectionGreyContentContainer>

      {/* Interaction frequency */}
      <DetailsSectionGreyContentContainer className={clsx(s.block, s.blockWithIcon)}>
        <span className={circleClass}>
          <ChartIcon />
        </span>
        <div className={clsx(s.blockBody, s.blockBodyLoose)}>
          <span className={s.blockLabel}>Interaction frequency</span>
          {freqValue}
        </div>
      </DetailsSectionGreyContentContainer>
    </div>
  );

  // Blue variant mirrors the Investor Details card: brand-subtle outline,
  // light-blue banner strip attached to the top carrying the same privacy
  // sentence the pill shows in the other variant, white body with the grey icon
  // blocks. The two must keep saying the same thing — they are one promise in
  // two shapes, and the audience on this card is the PL team, not the member.
  if (isBlue) {
    return (
      <DetailsSection classes={{ root: s.internalCardBlue }}>
        <div className={s.plBanner}>
          <LockIcon />
          <span>{PL_TEAM_ONLY}</span>
        </div>
        <div className={s.blueBody}>
          <DetailsSectionHeader title="Relationship" />
          {blocks}
        </div>
      </DetailsSection>
    );
  }

  return (
    <DetailsSection classes={{ root: s.internalCard }}>
      <DetailsSectionHeader title="Relationship">
        {/* The shared mark from profile-shared/, with this card's own audience.
            The job-board drawer's default sentence ("Visible to you and LabOS
            admins") describes a member's own private field; this card is PL's
            CRM notes *about* the member, gated on Affinity access they don't
            have — so "you" would be a PL staffer and the member never sees it
            at all. Same pill, same lock, different promise. */}
        <PlTeamOnlyPill label={PL_TEAM_ONLY} />
      </DetailsSectionHeader>
      {blocks}
    </DetailsSection>
  );
}

/* ---------- Inline icons ---------- */
// Local copy of the system ChartIcon using currentColor (the production icon
// hard-codes its fill, so it can't be recolored for the muted empty state).
const ChartIcon = () => (
  <svg viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path
      d="M12.9062 11.375C12.9062 11.549 12.8371 11.716 12.714 11.839C12.591 11.9621 12.424 12.0312 12.25 12.0312H1.75C1.57595 12.0312 1.40903 11.9621 1.28596 11.839C1.16289 11.716 1.09375 11.549 1.09375 11.375V2.625C1.09375 2.45095 1.16289 2.28403 1.28596 2.16096C1.40903 2.03789 1.57595 1.96875 1.75 1.96875C1.92405 1.96875 2.09097 2.03789 2.21404 2.16096C2.33711 2.28403 2.40625 2.45095 2.40625 2.625V8.03906L4.7857 5.65906C4.84667 5.59788 4.91912 5.54934 4.99888 5.51622C5.07865 5.4831 5.16418 5.46605 5.25055 5.46605C5.33692 5.46605 5.42244 5.4831 5.50221 5.51622C5.58198 5.54934 5.65442 5.59788 5.71539 5.65906L7 6.94531L9.35156 4.59375H8.75C8.57595 4.59375 8.40903 4.52461 8.28596 4.40154C8.16289 4.27847 8.09375 4.11155 8.09375 3.9375C8.09375 3.76345 8.16289 3.59653 8.28596 3.47346C8.40903 3.35039 8.57595 3.28125 8.75 3.28125H10.9375C11.1115 3.28125 11.2785 3.35039 11.4015 3.47346C11.5246 3.59653 11.5938 3.76345 11.5938 3.9375V6.125C11.5937 6.29905 11.5246 6.46597 11.4015 6.58904C11.2785 6.71211 11.1115 6.78125 10.9375 6.78125C10.7635 6.78125 10.5965 6.71211 10.4735 6.58904C10.3504 6.46597 10.2813 6.29905 10.2812 6.125V5.52344L7.4643 8.34094C7.40333 8.40212 7.33088 8.45066 7.25112 8.48378C7.17135 8.51691 7.08582 8.53396 6.99945 8.53396C6.91308 8.53396 6.82756 8.51691 6.74779 8.48378C6.66802 8.45066 6.59558 8.40212 6.53461 8.34094L5.25 7.05469L2.40625 9.89844V10.7188H12.25C12.424 10.7188 12.591 10.7879 12.714 10.911C12.8371 11.034 12.9062 11.201 12.9062 11.375Z"
      fill="currentColor"
    />
  </svg>
);

// Local lock icon (no lock exists in @/components/icons) — currentColor so the
// pill controls its slate tint. Matches the file's inline-icon pattern.
const LockIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path
      d="M12 6.667h-.667V5.333a3.333 3.333 0 0 0-6.666 0v1.334H4c-.736 0-1.333.597-1.333 1.333v5.333c0 .736.597 1.334 1.333 1.334h8c.736 0 1.333-.598 1.333-1.334V8c0-.736-.597-1.333-1.333-1.333Zm-6-1.334a2 2 0 0 1 4 0v1.334H6V5.333Zm2.667 6.334v1a.667.667 0 0 1-1.334 0v-1a1 1 0 1 1 1.334 0Z"
      fill="currentColor"
    />
  </svg>
);

const LocationIcon = () => (
  <svg width="16" height="16" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path
      d="M10 4.6875C9.32013 4.6875 8.65552 4.88911 8.09023 5.26682C7.52493 5.64454 7.08434 6.1814 6.82416 6.80953C6.56399 7.43765 6.49591 8.12881 6.62855 8.79562C6.76119 9.46243 7.08858 10.0749 7.56932 10.5557C8.05006 11.0364 8.66257 11.3638 9.32938 11.4964C9.99619 11.6291 10.6874 11.561 11.3155 11.3008C11.9436 11.0407 12.4805 10.6001 12.8582 10.0348C13.2359 9.46948 13.4375 8.80487 13.4375 8.125C13.4365 7.21363 13.074 6.33989 12.4295 5.69546C11.7851 5.05103 10.9114 4.68853 10 4.6875ZM10 9.6875C9.69097 9.6875 9.38887 9.59586 9.13192 9.42417C8.87497 9.25248 8.6747 9.00845 8.55644 8.72294C8.43818 8.43743 8.40723 8.12327 8.46752 7.82017C8.52781 7.51708 8.67663 7.23866 8.89515 7.02014C9.11367 6.80163 9.39208 6.65281 9.69517 6.59252C9.99827 6.53223 10.3124 6.56318 10.5979 6.68144C10.8835 6.7997 11.1275 6.99997 11.2992 7.25692C11.4709 7.51387 11.5625 7.81597 11.5625 8.125C11.5625 8.5394 11.3979 8.93683 11.1049 9.22985C10.8118 9.52288 10.4144 9.6875 10 9.6875ZM10 0.9375C8.09439 0.939568 6.26742 1.69748 4.91995 3.04495C3.57248 4.39242 2.81457 6.21939 2.8125 8.125C2.8125 14.1687 9.19063 18.7031 9.4625 18.893C9.62005 19.0032 9.8077 19.0624 10 19.0624C10.1923 19.0624 10.3799 19.0032 10.5375 18.893C11.7455 18.0027 12.8508 16.9808 13.8328 15.8461C16.0273 13.3258 17.1875 10.6539 17.1875 8.125C17.1854 6.21939 16.4275 4.39242 15.08 3.04495C13.7326 1.69748 11.9056 0.939568 10 0.9375ZM12.4453 14.5867C11.7004 15.4424 10.8822 16.2313 10 16.9445C9.1178 16.2313 8.29958 15.4424 7.55469 14.5867C6.25 13.0758 4.6875 10.7273 4.6875 8.125C4.6875 6.71604 5.24721 5.36478 6.2435 4.36849C7.23978 3.37221 8.59104 2.8125 10 2.8125C11.409 2.8125 12.7602 3.37221 13.7565 4.36849C14.7528 5.36478 15.3125 6.71604 15.3125 8.125C15.3125 10.7273 13.75 13.0758 12.4453 14.5867Z"
      fill="#455468"
    />
  </svg>
);

const MeetingIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path
      d="M12.667 2.667h-1.334V2a.667.667 0 0 0-1.333 0v.667H6V2a.667.667 0 1 0-1.333 0v.667H3.333c-.736 0-1.333.597-1.333 1.333v8.667c0 .736.597 1.333 1.333 1.333h9.334c.736 0 1.333-.597 1.333-1.333V4c0-.736-.597-1.333-1.333-1.333Zm0 10H3.333V6.667h9.334v6Zm0-7.334H3.333V4h9.334v1.333Z"
      fill="currentColor"
    />
  </svg>
);

const EmailIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path
      d="M13.333 2.667H2.667c-.736 0-1.333.597-1.333 1.333v8c0 .736.597 1.333 1.333 1.333h10.666c.736 0 1.334-.597 1.334-1.333V4c0-.736-.598-1.333-1.334-1.333Zm0 2.666L8 8.667 2.667 5.333V4L8 7.333 13.333 4v1.333Z"
      fill="currentColor"
    />
  </svg>
);

const InfoIcon = () => (
  <svg
    width="15"
    height="15"
    viewBox="0 0 16 16"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    style={{ flexShrink: 0, marginTop: 1 }}
  >
    <path
      d="M8 1.333A6.667 6.667 0 1 0 8 14.667 6.667 6.667 0 0 0 8 1.333Zm0 12A5.333 5.333 0 1 1 8 2.667a5.333 5.333 0 0 1 0 10.666ZM8 7a.667.667 0 0 0-.667.667v2.666a.667.667 0 0 0 1.334 0V7.667A.667.667 0 0 0 8 7Zm0-2.667a.833.833 0 1 0 0 1.667.833.833 0 0 0 0-1.667Z"
      fill="#8897ae"
    />
  </svg>
);

const RepoIcon = () => (
  <svg
    width="40"
    height="40"
    viewBox="0 0 40 40"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    style={{ flexShrink: 0, minWidth: 40 }}
  >
    <path
      d="M10.625 27.3008C10.1578 27.3008 9.69957 27.4214 9.29492 27.6504L9.125 27.7559C8.6812 28.0524 8.33521 28.4737 8.13086 28.9668C7.9265 29.4602 7.87238 30.0036 7.97656 30.5273C8.06776 30.9857 8.27635 31.4114 8.58008 31.7637L8.71582 31.9092C9.09342 32.2868 9.57488 32.5443 10.0986 32.6484C10.5567 32.7395 11.0293 32.71 11.4707 32.5645L11.6582 32.4951C12.0899 32.3163 12.4667 32.0286 12.7529 31.6621L12.8701 31.5C13.1666 31.0561 13.3252 30.5339 13.3252 30C13.3251 29.3736 13.1074 28.7694 12.7139 28.2891L12.5342 28.0908C12.0279 27.5846 11.341 27.3008 10.625 27.3008ZM11.1514 7.35254C10.6933 7.26148 10.2207 7.29092 9.7793 7.43652L9.5918 7.50586C9.0985 7.71019 8.67656 8.05608 8.37988 8.5C8.08328 8.9439 7.92489 9.46613 7.9248 10C7.9248 10.6266 8.14245 11.2315 8.53613 11.7119L8.71582 11.9092C9.22217 12.4155 9.90892 12.7002 10.625 12.7002C11.0922 12.7002 11.5504 12.5796 11.9551 12.3506L12.125 12.2451C12.569 11.9484 12.9148 11.5265 13.1191 11.0332C13.3234 10.5399 13.3776 9.99728 13.2734 9.47363C13.1693 8.94988 12.9118 8.46842 12.5342 8.09082C12.2037 7.76045 11.7939 7.52256 11.3457 7.39844L11.1514 7.35254ZM30.4082 7.50586C29.9767 7.32713 29.5072 7.26366 29.0459 7.32031L28.8486 7.35254C28.3904 7.44368 27.9645 7.65157 27.6123 7.95508L27.4658 8.09082C27.1355 8.42118 26.8976 8.83125 26.7734 9.2793L26.7266 9.47363C26.6354 9.93193 26.6648 10.4051 26.8105 10.8467L26.8809 11.0332C27.0852 11.5265 27.431 11.9484 27.875 12.2451C28.319 12.5418 28.841 12.7002 29.375 12.7002C30.0015 12.7002 30.6055 12.4825 31.0859 12.0889L31.2842 11.9092C31.7904 11.4029 32.0752 10.716 32.0752 10C32.0751 9.46613 31.9167 8.9439 31.6201 8.5C31.3605 8.11156 31.0051 7.79805 30.5898 7.58887L30.4082 7.50586ZM28.3252 14.6895L28.1748 14.6504C27.4142 14.454 26.7152 14.0744 26.1377 13.5469L25.8984 13.3125C25.2796 12.6623 24.8551 11.8508 24.6738 10.9717C24.5153 10.2025 24.5483 9.40786 24.7676 8.65723L24.873 8.33887C25.1454 7.60212 25.5936 6.94495 26.1768 6.42383L26.4346 6.20898C27.1441 5.6591 27.9937 5.31886 28.8867 5.22754C29.668 5.14765 30.4551 5.26162 31.1797 5.55566L31.4863 5.69238C32.1918 6.03796 32.8003 6.55054 33.2598 7.18359L33.4473 7.46191C33.8631 8.12826 34.108 8.88494 34.1631 9.66504L34.1748 10.001C34.1737 10.9986 33.8628 11.9695 33.2871 12.7803L33.1689 12.9395C32.5175 13.7808 31.6051 14.3828 30.5752 14.6504L30.4248 14.6895V17.5C30.4248 18.4415 30.0505 19.345 29.3848 20.0107C28.719 20.6763 27.8164 21.0508 26.875 21.0508H13.125C12.7885 21.0508 12.4641 21.1675 12.2061 21.3789L12.0996 21.4756C11.828 21.7474 11.6749 22.1157 11.6748 22.5V25.3115L11.8252 25.3506C12.9562 25.6427 13.942 26.3369 14.5977 27.3037C15.2533 28.2706 15.5339 29.4436 15.3867 30.6025C15.2487 31.689 14.7438 32.6935 13.959 33.4512L13.7979 33.5996C12.9213 34.3718 11.7932 34.7979 10.625 34.7979C9.52972 34.7978 8.46967 34.4234 7.61914 33.7402L7.45215 33.5996C6.63043 32.8757 6.08214 31.894 5.89551 30.8193L5.86328 30.6025C5.7253 29.5159 5.96348 28.4172 6.53418 27.4873L6.65234 27.3037C7.30799 26.3369 8.29379 25.6427 9.4248 25.3506L9.5752 25.3115V14.6895L9.4248 14.6504C8.36446 14.3766 7.43197 13.749 6.7793 12.875L6.65234 12.6973C6.03757 11.7907 5.75267 10.7027 5.84082 9.61523L5.86328 9.39844C6.00127 8.31202 6.50627 7.30744 7.29102 6.5498L7.45215 6.40137C8.32874 5.62912 9.45676 5.20313 10.625 5.20312C11.7203 5.20312 12.7803 5.57752 13.6309 6.26074L13.7979 6.40137C14.6196 7.12535 15.1679 8.10689 15.3545 9.18164L15.3867 9.39844C15.5247 10.4851 15.2865 11.5838 14.7158 12.5137L14.5977 12.6973C13.942 13.664 12.9562 14.3583 11.8252 14.6504L11.6748 14.6895V19.25L11.9424 19.1543C12.227 19.0529 12.5231 18.9885 12.8232 18.9629L13.125 18.9502H26.875C27.2115 18.9502 27.5359 18.8335 27.7939 18.6221L27.9004 18.5254C28.1722 18.2535 28.3252 17.8845 28.3252 17.5V14.6895Z"
      fill="#93C5FD"
      stroke="white"
      strokeWidth="0.4"
    />
  </svg>
);

const RepoLinkIcon = () => (
  <svg width="10" height="10" viewBox="0 0 10 10" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path
      d="M0.84375 8.93359C0.953125 9.07031 1.11719 9.125 1.28125 9.125C1.47266 9.125 1.63672 9.07031 1.74609 8.93359L8.0625 2.61719V7.59375C8.0625 7.97656 8.36328 8.25 8.71875 8.25C9.10156 8.25 9.375 7.97656 9.375 7.59375V1.03125C9.375 0.675781 9.10156 0.375 8.71875 0.375H2.15625C1.80078 0.375 1.5 0.675781 1.5 1.03125C1.5 1.41406 1.80078 1.6875 2.15625 1.6875H7.16016L0.84375 8.00391C0.570312 8.27734 0.570312 8.6875 0.84375 8.93359Z"
      fill="#0F172A"
    />
  </svg>
);
