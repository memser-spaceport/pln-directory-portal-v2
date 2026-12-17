'use client';

/*
 * A researcher's profile as its own page, in the member profile's two designed layouts
 * (profile-simplified). Review switch "Layout":
 *
 * Simplified (default) — profile-simplified's member page:
 *   header card (photo, name, affiliation | role | location, tags; Current research in the bio
 *   slot), then "Meet <first name>" (member-profile's MeetCard: Office hours with Schedule Meeting
 *   and past bookings, then Intro via the PL team), then Profile (Public work, Teams, Project
 *   Contributions) | People | Activity tabs, and a right rail.
 * Cover — profile-simplified's "Version: Cover" (Whop frame): a left-aligned header on a cover
 *   band, two equal presses (Follow, then the main way in), tabs, then content left and
 *   "Get in touch about" + Details on the right.
 *
 * Reuse map
 * - Page shell     → @/app/members/[id]/page.module.scss
 * - Header card    → ProfileDetails.module.scss root + MemberDetailHeader.module.scss grid, with
 *                    member-profile's phone overrides (MemberProfile.module.scss)
 * - Meet card      → profile-shared/ActionsArea (ActionsAreaCard, ActionsAreaOption, IntroOption),
 *                    member-profile's office-hours fact and chip classes, production's OfficeHoursView badge
 * - Cover frame    → profile-simplified/CenteredLayout (Hero, Body, SideCard, SideLines, PinIcon, useFollow)
 * - Contact rail   → profile-shared/GetInTouchCard (+ IntroPress, ScheduleMeetingPress)
 * - Follow         → follow-shared/FollowPill
 * - Sections, tabs → DetailsSection family, production Tabs, TagsList
 * - Teams, projects → production TeamsList + ContributionsList (member-profile's TeamsCard, ContributionsCard)
 * Deviations: no contact links (researchers have none in this mock) — ORCID sits with the current
 * research; the rail lists researchers in the same focus area (the shared SuggestedRail links to the
 * Maya prototype); Back returns to the directory view instead of routing.
 */

import React, { useState } from 'react';
import clsx from 'clsx';
import { Badge } from '@/components/common/Badge';
import { Tabs } from '@/components/common/Tabs';
import {
  DetailsSection,
  DetailsSectionHeader,
  DetailsSectionGreyContentContainer,
} from '@/components/common/profile/DetailsSection';
import { TagsList } from '@/components/common/profile/TagsList';
import { TeamsList } from '@/components/page/member-details/TeamsDetails/components/TeamsList';
import { ContributionsList } from '@/components/page/member-details/ContributionsDetails/components/ContributionsList';
import type { IMember } from '@/types/members.types';
import type { IUserInfo } from '@/types/shared.types';
import { ChevronIcon, ExternalIcon } from '@/components/page/spv-spotlight/icons';
import { CalendarBlankIcon } from '@/components/icons';
import { useDefaultAvatar } from '@/hooks/useDefaultAvatar';
import { useIsMobile } from '@/hooks/useIsMobile';

import page from '@/app/members/[id]/page.module.scss';
import h from '@/components/page/member-details/MemberDetailHeader/MemberDetailHeader.module.scss';
import profile from '@/components/page/member-details/ProfileDetails/ProfileDetails.module.scss';
import office from '@/components/page/member-details/OfficeHoursDetails/components/OfficeHoursView/OfficeHoursView.module.scss';
import mp from '../member-profile/MemberProfile.module.scss';
import cover from '../profile-simplified/CenteredLayout.module.scss';

import { ActionsAreaCard, ActionsAreaOption, IntroOption } from '../profile-shared/ActionsArea';
import { GetInTouchCard, IntroPress } from '../profile-shared/GetInTouchCard';
import { Hero, Body, SideCard, SideLines, PinIcon, useFollow } from '../profile-simplified/CenteredLayout';
import { FollowPill } from '../follow-shared/FollowPill';
import { RequestIntroButton } from '../intro-shared/RequestIntroButton';
import type { useRequestIntro } from '../intro-shared/useRequestIntro';
import { PersonAvatar } from './PersonAvatar';
import { ResearcherEvents, ResearcherForum } from './ResearcherActivity';
import { collectCoauthors, relationSentence } from './ResearcherProfileDrawer';
import { focusLabel, formatMonth, formatUpdated, type Researcher } from './mocks';
import s from './ResearcherRegistry.module.scss';

export type ProfileLayout = 'simplified' | 'cover';
type Tab = 'work' | 'people' | 'activity';

type Props = {
  researcher: Researcher;
  all: Researcher[];
  intro: ReturnType<typeof useRequestIntro>;
  layout: ProfileLayout;
  onOpen: (id: string) => void;
  onBack: () => void;
  backLabel: string;
};

/** Fictional, steady per person (no randomness: SSR and the client must agree). */
const pastBookings = (r: Researcher) => ((r.id.length * 7) % 23) + 3;

export const ResearcherProfilePage = (props: Props) =>
  props.layout === 'cover' ? <CoverPage {...props} /> : <SimplifiedPage {...props} />;

/* ---------------- Simplified ---------------- */

function SimplifiedPage({ researcher: r, all, intro, onOpen, onBack, backLabel }: Props) {
  const [tab, setTab] = useState<Tab>('work');
  const isMobile = useIsMobile();
  const size = isMobile ? 's' : 'xs';
  const first = r.name.split(' ')[0];
  const onIntro = () => intro.request({ uid: r.id, name: r.name, kind: 'member' });

  return (
    <div className={mp.pageBackdrop}>
      <div className={page.memberDetail}>
        <div className={page.container}>
          <div className={page.content}>
            <BackLink label={backLabel} onBack={onBack} />
            <div className={page.memberDetail__container}>
              <HeaderCard r={r} />

              {/* member-profile's MeetCard, for a researcher: office hours (when kept) with the
                  booking press, then the intro — bordered beside a booking, glossy alone. */}
              {!r.isYou && (
                <ActionsAreaCard title={`Meet ${first}`} rootClassName={mp.card}>
                  {r.officeHours && (
                    <ActionsAreaOption
                      title="Office hours"
                      lede={<>Short 1:1 calls with {r.name} — no introduction needed.</>}
                      press={<SchedulePress r={r} size={size} className={mp.meetSchedule} />}
                    >
                      <div className={mp.ohFact}>
                        <span className={mp.ohFactLabel}>Past bookings</span>
                        <span className={mp.ohFactValue}>{pastBookings(r)}</span>
                      </div>
                      <div className={mp.ohGroups}>
                        <div className={mp.ohGroup}>
                          <p className={mp.ohGroupLabel}>Can help with</p>
                          <ul className={mp.ohChips}>
                            {r.topics.map((t) => (
                              <li key={t} className={office.badge}>
                                {t}
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </ActionsAreaOption>
                  )}
                  <IntroOption
                    lede={
                      r.officeHours ? (
                        <>
                          Don&apos;t know {first}? Request the PL team to make an introduction.
                          <br />
                          Booking an office hours slot is faster than waiting for an intro.
                        </>
                      ) : (
                        <>Don&apos;t know {first}? Request the PL team to make an introduction.</>
                      )
                    }
                    name={r.name}
                    requested={intro.requested(r.id)}
                    onRequest={onIntro}
                    primary={!r.officeHours}
                    size={size}
                  />
                </ActionsAreaCard>
              )}

              <ProfileTabs r={r} all={all} tab={tab} setTab={setTab} className={s.profileTabs} />
              <TabContent r={r} all={all} tab={tab} onOpen={onOpen} />

              <div className={mp.suggestionsMobile}>
                <RelatedCard r={r} all={all} onOpen={onOpen} />
              </div>
            </div>
          </div>

          <div className={page.desktopOnly}>
            <div style={{ visibility: 'hidden' }}>
              <BackLink label={backLabel} onBack={onBack} />
            </div>
            <div className={mp.rail}>
              <RelatedCard r={r} all={all} onOpen={onOpen} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* Production's header card: photo, name, the facts line, tags; Current research in the bio slot. */
function HeaderCard({ r }: { r: Researcher }) {
  const fallback = useDefaultAvatar(r.name);
  return (
    <div className={clsx(profile.root, mp.card)}>
      <div className={clsx(h.header, mp.mHeader)}>
        <div className={h.headerProfile}>
          <img className={clsx(h.headerProfileImg, mp.mAvatar)} src={r.photo ?? fallback} alt={r.name} />
        </div>
        <div className={clsx(h.headerDetails, mp.mDetails, mp.detailsWide)}>
          <div className={mp.factsWrap}>
            <div className={h.specificsHdr}>
              <h1 className={clsx(h.specificsName, mp.mName)}>{r.name}</h1>
              {r.isYou && <Badge variant="brand">You</Badge>}
            </div>
            <div className={clsx(h.roleAndLocation, mp.factsFull)}>
              <div className={clsx(h.metaList, mp.mRole)}>
                <div className={clsx(h.metaItem, h.teams)}>
                  <p className={h.teamsName} title={r.affiliation}>
                    {r.affiliation ?? 'Independent'}
                  </p>
                </div>
                <div className={clsx(h.metaItem, mp.mRoleFirst)}>
                  <p className={h.role}>{r.role}</p>
                </div>
                {r.location && (
                  <div className={h.metaItem}>
                    <div className={h.location}>
                      <LocationIcon />
                      <p className={h.locationName}>{r.location}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
        <div className={clsx(h.tags, mp.mTags, mp.fullRow)}>
          <span className={s.pageFocusTag}>{focusLabel(r.focus)}</span>
          <TagsList
            tags={r.topics.map((title) => ({ title }))}
            tagsToShow={5}
            classes={{ tag: clsx(mp.skillTag, s.pageTag) }}
          />
        </div>
      </div>
      <div className={clsx(profile.bioContainer, mp.mBio, mp.bioCloser)}>
        <div className={mp.bioLabel}>Current research</div>
        <DetailsSectionGreyContentContainer>
          <CurrentResearch r={r} />
        </DetailsSectionGreyContentContainer>
      </div>
    </div>
  );
}

/* ---------------- Cover ---------------- */

function CoverPage({ researcher: r, all, intro, onOpen, onBack, backLabel }: Props) {
  const [tab, setTab] = useState<Tab>('work');
  const follow = useFollow(r.name);
  const fallback = useDefaultAvatar(r.name);
  const onIntro = () => intro.request({ uid: r.id, name: r.name, kind: 'member' });

  /* Whop's pair: Follow, then the main way in — Schedule Meeting with office hours, the glossy intro without. */
  const presses = r.isYou ? null : (
    /* Content-width presses ("Make buttons not so wide"): one row spanning the Hero's two-column grid. */
    <div className={s.coverPresses}>
      <FollowPill
        following={follow.following}
        onToggle={follow.toggle}
        name={r.name}
        size="s"
        className={s.coverPress}
      />
      {r.officeHours ? (
        <SchedulePress r={r} size="s" className={s.coverPress} />
      ) : (
        <RequestIntroButton
          requested={intro.requested(r.id)}
          onClick={onIntro}
          name={r.name}
          size="s"
          className={s.coverPress}
        />
      )}
    </div>
  );

  return (
    <div className={cover.page}>
      <div className={cover.container}>
        <BackLink label={backLabel} onBack={onBack} />
        <Hero
          picture={r.photo ?? fallback}
          name={r.name}
          facts={
            <>
              <span>{r.role}</span>
              <span className={cover.dot} aria-hidden="true">
                ·
              </span>
              <span className={cover.factStrong}>{r.affiliation ?? 'Independent'}</span>
              {r.location && (
                <>
                  <span className={cover.dot} aria-hidden="true">
                    ·
                  </span>
                  <span className={cover.factIcon}>
                    <PinIcon />
                    {r.location}
                  </span>
                </>
              )}
            </>
          }
          tags={[focusLabel(r.focus), ...r.topics].map((title) => ({ title }))}
          presses={presses}
          tabs={<ProfileTabs r={r} all={all} tab={tab} setTab={setTab} className={cover.tabs} />}
        />
        <Body
          main={
            <>
              {/* What they work on now leads the content, as the bio slot does on the simplified page. */}
              <DetailsSection classes={{ root: mp.card }}>
                <DetailsSectionHeader title="Current research" />
                <DetailsSectionGreyContentContainer>
                  <CurrentResearch r={r} />
                </DetailsSectionGreyContentContainer>
              </DetailsSection>
              <TabContent r={r} all={all} tab={tab} onOpen={onOpen} />
            </>
          }
          side={
            <>
              {/* The reasons, then the second way in: the intro, bordered under the header's Schedule Meeting. */}
              <GetInTouchCard reasons={{ problem: r.current.title, offer: r.topics.join(', ') }}>
                {!r.isYou && r.officeHours && (
                  <IntroPress name={r.name} primary={false} requested={intro.requested(r.id)} onRequest={onIntro} />
                )}
              </GetInTouchCard>
              <SideCard title="Details">
                <SideLines
                  lines={[
                    ['Focus area', focusLabel(r.focus)],
                    ...(r.location ? ([['Location', r.location]] as [string, React.ReactNode][]) : []),
                    ...(r.orcid
                      ? ([
                          [
                            'ORCID iD',
                            <a key="o" className={s.factLink} href="#" onClick={(e) => e.preventDefault()}>
                              {r.orcid}
                              <ExternalIcon />
                            </a>,
                          ],
                        ] as [string, React.ReactNode][])
                      : []),
                    ...(r.officeHours
                      ? ([['Office hours', `${pastBookings(r)} past bookings`]] as [string, React.ReactNode][])
                      : []),
                    ['Updated', formatUpdated(r.updatedAt).replace(/^Updated (\w)/, (_, c: string) => c.toUpperCase())],
                  ]}
                />
              </SideCard>
              <RelatedCard r={r} all={all} onOpen={onOpen} />
            </>
          }
        />
      </div>
      {follow.layer}
    </div>
  );
}

/* ---------------- Shared parts ---------------- */

function BackLink({ label, onBack }: { label: string; onBack: () => void }) {
  return (
    <button type="button" className={clsx(s.backLink, s.pageBack)} onClick={onBack}>
      <ChevronIcon direction="left" />
      {label}
    </button>
  );
}

function SchedulePress({ r, size, className }: { r: Researcher; size: 'xs' | 's'; className?: string }) {
  return (
    <button
      type="button"
      className={clsx(office.primaryButton, mp.scheduleBtn, size === 's' && mp.scheduleBtnS, className)}
      aria-label={`Schedule a meeting with ${r.name}`}
      onClick={() => window.open(r.officeHours, '_blank', 'noopener')}
    >
      <CalendarBlankIcon className={mp.scheduleGlyph} aria-hidden="true" />
      Schedule Meeting
    </button>
  );
}

function CurrentResearch({ r }: { r: Researcher }) {
  return (
    <>
      <p className={s.pageCurrentTitle}>{r.current.title}</p>
      <div className={mp.bio}>{r.current.summary}</div>
      <p className={s.pageMeta}>
        Since {formatMonth(r.current.since)} · {formatUpdated(r.updatedAt)}
        {r.orcid && (
          <>
            {' · '}
            <a className={s.factLink} href="#" onClick={(e) => e.preventDefault()}>
              ORCID {r.orcid}
              <ExternalIcon />
            </a>
          </>
        )}
      </p>
    </>
  );
}

function ProfileTabs({
  r,
  all,
  tab,
  setTab,
  className,
}: {
  r: Researcher;
  all: Researcher[];
  tab: Tab;
  setTab: (t: Tab) => void;
  className?: string;
}) {
  const people = collectCoauthors(r, all).length + r.collaborators.filter((c) => all.some((p) => p.id === c.id)).length;
  return (
    <Tabs
      value={tab}
      onValueChange={(v) => setTab(v as Tab)}
      tabs={[
        /* "Profile", as on the member profile: Public work, then Teams and Project Contributions. */
        { value: 'work', label: 'Profile' },
        { value: 'people', label: 'People', badge: people ? String(people) : undefined },
        { value: 'activity', label: 'Activity' },
      ]}
      classes={{ root: className }}
    />
  );
}

function TabContent({
  r,
  all,
  tab,
  onOpen,
}: {
  r: Researcher;
  all: Researcher[];
  tab: Tab;
  onOpen: (id: string) => void;
}) {
  const coauthors = collectCoauthors(r, all);
  const collaborators = r.collaborators
    .map((c) => ({ ...c, person: all.find((p) => p.id === c.id) }))
    .filter((c): c is typeof c & { person: Researcher } => !!c.person);

  if (tab === 'activity') {
    return (
      <>
        <ResearcherEvents r={r} all={all} frame="page" />
        <ResearcherForum key={r.id} r={r} frame="page" />
      </>
    );
  }

  if (tab === 'work') {
    return (
      <>
        <DetailsSection classes={{ root: mp.card }}>
          <DetailsSectionHeader title={r.works.length ? `Public work (${r.works.length})` : 'Public work'} />
          <DetailsSectionGreyContentContainer>
            {r.works.length === 0 ? (
              <p className={s.empty}>No public work yet.</p>
            ) : (
              <ul className={clsx(s.rows, s.workList)}>
                {r.works.map((w) => {
                  const inDirectory = w.coauthorIds
                    .map((id) => all.find((p) => p.id === id))
                    .filter((p): p is Researcher => !!p);
                  const authors = [
                    ...inDirectory.map((p) => (
                      <button key={p.id} type="button" className={s.inlinePerson} onClick={() => onOpen(p.id)}>
                        {p.name}
                      </button>
                    )),
                    ...(w.otherCoauthors ?? []).map((n) => <span key={n}>{n}</span>),
                  ];
                  return (
                    <li key={w.title} className={s.workRow}>
                      <div className={s.workMain}>
                        <a className={s.workTitle} href="#" onClick={(e) => e.preventDefault()}>
                          {w.title}
                          <span className={s.workOut} aria-hidden>
                            <ExternalIcon />
                          </span>
                        </a>
                        <p className={s.meta}>{[w.kind, w.venue, w.year].filter(Boolean).join(' · ')}</p>
                        {authors.length > 0 && (
                          <p className={s.workAuthors}>
                            With{' '}
                            {authors.map((node, i) => (
                              <React.Fragment key={i}>
                                {node}
                                {i < authors.length - 1 ? ', ' : ''}
                              </React.Fragment>
                            ))}
                          </p>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </DetailsSectionGreyContentContainer>
        </DetailsSection>
        <TeamsAndProjects r={r} />
      </>
    );
  }

  return (
    <>
      <DetailsSection classes={{ root: mp.card }}>
        <DetailsSectionHeader title="Co-authors" />
        <DetailsSectionGreyContentContainer>
          {coauthors.length === 0 ? (
            <p className={s.empty}>No co-authors on public work yet.</p>
          ) : (
            <ul className={s.rows}>
              {coauthors.map((c) => (
                <li key={c.key} className={s.personRow}>
                  <PersonAvatar
                    name={c.name}
                    photo={c.id ? all.find((p) => p.id === c.id)?.photo : undefined}
                    size="small"
                  />
                  <div className={s.personText}>
                    {c.id ? (
                      <button type="button" className={s.personName} onClick={() => onOpen(c.id!)}>
                        {c.name}
                      </button>
                    ) : (
                      <span className={s.personNameStatic}>
                        {c.name} <span className={s.meta}>· Not in the directory</span>
                      </span>
                    )}
                    <p className={s.meta}>
                      {c.works.length} shared {c.works.length === 1 ? 'work' : 'works'}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </DetailsSectionGreyContentContainer>
      </DetailsSection>
      <DetailsSection classes={{ root: mp.card }}>
        <DetailsSectionHeader title="Research collaborators" />
        <DetailsSectionGreyContentContainer>
          {collaborators.length === 0 ? (
            <p className={s.empty}>No collaborators listed yet.</p>
          ) : (
            <ul className={s.rows}>
              {collaborators.map((c) => (
                <li key={c.id} className={s.personRow}>
                  <PersonAvatar name={c.person.name} photo={c.person.photo} size="small" />
                  <div className={s.personText}>
                    <button type="button" className={s.personName} onClick={() => onOpen(c.id)}>
                      {c.person.name}
                    </button>
                    <p className={s.relation}>
                      <Badge variant="brand">{c.relation}</Badge>
                      <span>{relationSentence(r.name, c.person.name, c.relation)}</span>
                    </p>
                    <p className={s.meta}>{c.context}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </DetailsSectionGreyContentContainer>
      </DetailsSection>
    </>
  );
}

/* The member profile's Teams and Project Contributions sections (member-profile's TeamsCard and
   ContributionsCard): production's lists, read-only, fed the researcher as a member. */
const VIEWER = { uid: 'viewer', name: 'Viewer', email: 'viewer@pl.org' } as unknown as IUserInfo;

function TeamsAndProjects({ r }: { r: Researcher }) {
  const member = {
    uid: r.id,
    name: r.name,
    teams: r.teams ?? [],
    projectContributions: r.projectContributions ?? [],
  } as unknown as IMember;
  const teamCount = r.teams?.length ?? 0;
  return (
    <>
      <DetailsSection classes={{ root: mp.card }}>
        <DetailsSectionHeader title={teamCount ? `Teams (${teamCount})` : 'Teams'} />
        <TeamsList member={member} userInfo={VIEWER} isEditable={false} onEdit={() => {}} />
      </DetailsSection>
      <DetailsSection classes={{ root: mp.card }}>
        <ContributionsList member={member} userInfo={VIEWER} isEditable={false} onAdd={() => {}} onEdit={() => {}} />
      </DetailsSection>
    </>
  );
}

/** The rail: researchers in the same focus area, most recently updated first; each opens in place. */
function RelatedCard({ r, all, onOpen }: { r: Researcher; all: Researcher[]; onOpen: (id: string) => void }) {
  const related = all
    .filter((p) => p.id !== r.id && !p.isYou && p.focus === r.focus)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 3);
  if (related.length === 0) return null;
  return (
    <SideCard title={`More in ${focusLabel(r.focus)}`}>
      <ul className={s.relatedList}>
        {related.map((p) => (
          <li key={p.id} className={s.personRow}>
            <PersonAvatar name={p.name} photo={p.photo} size="small" />
            <div className={s.personText}>
              <button type="button" className={s.personName} onClick={() => onOpen(p.id)}>
                {p.name}
              </button>
              <p className={s.meta}>{[p.role, p.affiliation].filter(Boolean).join(' · ')}</p>
            </div>
          </li>
        ))}
      </ul>
    </SideCard>
  );
}

/* Copied from the member-profile prototype (production MemberDetailHeader's pin). */
const LocationIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
    <path
      d="M8 4a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Zm0 4a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Zm0-7a5.506 5.506 0 0 0-5.5 5.5c0 1.963.907 4.043 2.625 6.016a15.894 15.894 0 0 0 2.59 2.393.5.5 0 0 0 .574 0 15.9 15.9 0 0 0 2.586-2.393C12.59 10.543 13.5 8.463 13.5 6.5A5.506 5.506 0 0 0 8 1Zm0 12.875C6.967 13.063 3.5 10.078 3.5 6.5a4.5 4.5 0 0 1 9 0c0 3.577-3.467 6.563-4.5 7.375Z"
      fill="var(--foreground-neutral-secondary, #455468)"
    />
  </svg>
);
