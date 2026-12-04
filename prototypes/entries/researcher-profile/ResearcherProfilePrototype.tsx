'use client';

/*
 * Research profile — LAB-3484 (evidence + test plan in LAB-3482).
 *
 * Purpose: help a peer decide whether to contact someone, not reproduce a CV.
 * Main column answers, in order:
 *   1. Find a fit        → current research line, topics, methods & tools
 *   2. Check the work    → 1–3 selected public links (title, type, year, where it lives)
 * Right rail (sticky on desktop) answers:
 *   3. Reason to contact → open problem / can help with / looking for, + Schedule Meeting or Request an intro
 *   and holds the identity facts reused from LabOS (affiliation, location, ORCID, member profile).
 *
 * Patterns from Mobbin (2026-12-02):
 * - Main story + facts/contact rail — Dribbble, Contra and Confluence profile "About" pages.
 * - "Available for" card with icon rows — Hashnode "I am available for", Contra's signal rows.
 * - Work list with a type icon per row and a meta line — Confluence "Worked on".
 *
 * Reuse map:
 * - Badge  → @/components/common/Badge   (work type)
 * - Get in touch → profile-shared/GetInTouchCard (Schedule Meeting / Request an intro presses)
 * - Tag    → @/components/ui/Tag         (topics, methods)
 * - Avatar → useDefaultAvatar            (same fallback avatar as the directory card)
 *
 * Prototype-only: the bar at the top switches researcher (?id=) and section order
 * (?order=publication) for the "current-work-first vs publication-first" sessions.
 */

import { useMemo, useState, type ReactNode } from 'react';
import Link from 'next/link';
import clsx from 'clsx';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

import { Badge } from '@/components/common/Badge';
import { Tag } from '@/components/ui/Tag';
import { Tabs } from '@/components/common/Tabs';
import { CalendarBlankIcon } from '@/components/icons';
import {
  DetailsSection,
  DetailsSectionHeader,
  DetailsSectionGreyContentContainer,
} from '@/components/common/profile/DetailsSection';
import office from '@/components/page/member-details/OfficeHoursDetails/components/OfficeHoursView/OfficeHoursView.module.scss';
import { useDefaultAvatar } from '@/hooks/useDefaultAvatar';

import { PrototypeNavBar } from '../nav-shared/PrototypeNavBar';
import { PrototypeMobileNav } from '../nav-shared/PrototypeMobileNav';
import { GetInTouchCard, IntroPress, ScheduleMeetingPress } from '../profile-shared/GetInTouchCard';
import { useRequestIntro } from '../intro-shared/useRequestIntro';
import { RequestIntroButton } from '../intro-shared/RequestIntroButton';
import { FollowPill } from '../follow-shared/FollowPill';
import { Hero, Body, SideCard, SideLines, PinIcon, useFollow } from '../profile-simplified/CenteredLayout';
import cs from '../profile-simplified/CenteredLayout.module.scss';
import mp from '../member-profile/MemberProfile.module.scss';

import { DIRECTORY_PATH, RESEARCHERS, formatUpdated, type Researcher, type WorkType } from '../researcher-shared/mocks';
import s from './ResearcherProfilePrototype.module.scss';

type Order = 'current' | 'publication';
type Layout = 'page' | 'profile';

const MEMBER_PROFILE_PATH = '/prototypes/member-profile';

export default function ResearcherProfilePrototype() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const id = params?.get('id') ?? RESEARCHERS[0].id;
  const order: Order = params?.get('order') === 'publication' ? 'publication' : 'current';
  const layout: Layout = params?.get('layout') === 'profile' ? 'profile' : 'page';
  const researcher = useMemo(() => RESEARCHERS.find((r) => r.id === id) ?? RESEARCHERS[0], [id]);

  const setParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(params?.toString() ?? '');
    if (value) next.set(key, value);
    else next.delete(key);
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const current = <CurrentResearch key="current" r={researcher} />;
  const work = <SelectedWork key="work" r={researcher} />;

  return (
    <>
      <PrototypeNavBar hasUnreadNews={false} newsHref="/prototypes/homepage?state=signed-in" />
      <PrototypeMobileNav hasUnreadNews={false} newsHref="/prototypes/homepage?state=signed-in" />
      <div className={s.page}>
        <div className={s.protoBar} role="region" aria-label="Prototype controls">
          <span className={s.protoLabel}>Prototype</span>
          <label className={s.protoField}>
            <span>Researcher</span>
            <select value={researcher.id} onChange={(e) => setParam('id', e.target.value)}>
              {RESEARCHERS.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                  {r.works.length === 0 && r.methods.length === 0 ? ' (required fields only)' : ''}
                </option>
              ))}
            </select>
          </label>
          <div className={s.segmented} role="group" aria-label="Layout">
            <button
              type="button"
              className={clsx(s.segment, layout === 'page' && s.segmentActive)}
              onClick={() => setParam('layout', null)}
            >
              Research page
            </button>
            <button
              type="button"
              className={clsx(s.segment, layout === 'profile' && s.segmentActive)}
              onClick={() => setParam('layout', 'profile')}
            >
              On member profile
            </button>
          </div>
          {layout === 'page' && (
            <div className={s.segmented} role="group" aria-label="Section order">
              <button
                type="button"
                className={clsx(s.segment, order === 'current' && s.segmentActive)}
                onClick={() => setParam('order', null)}
              >
                Current work first
              </button>
              <button
                type="button"
                className={clsx(s.segment, order === 'publication' && s.segmentActive)}
                onClick={() => setParam('order', 'publication')}
              >
                Publication first
              </button>
            </div>
          )}
        </div>

        {layout === 'profile' ? (
          <ResearcherOnProfile key={researcher.id} r={researcher} />
        ) : (
          <div className={s.container}>
            <Link href={DIRECTORY_PATH} className={s.back}>
              <ArrowLeftIcon /> Researchers
            </Link>

            <Header r={researcher} />

            <div className={s.layout}>
              <main className={s.main}>{order === 'current' ? [current, work] : [work, current]}</main>

              <aside className={s.rail}>
                <GetInTouch r={researcher} />
                <Details r={researcher} />
              </aside>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

/* ---------- Header: reused LabOS identity + affiliation ---------- */

function Header({ r }: { r: Researcher }) {
  const avatar = useDefaultAvatar(r.name);
  return (
    <section className={clsx(s.card, s.header)}>
      <img className={s.avatar} src={avatar} alt="" width={72} height={72} />
      <div className={s.identity}>
        <h1 className={s.name}>{r.name}</h1>
        <p className={s.affiliation}>
          {r.role} · {r.team}
        </p>
        {r.location && <p className={s.location}>{r.location}</p>}
      </div>
    </section>
  );
}

/* ---------- Section chrome: the research page's card, or a member-profile section ---------- */

type Variant = 'page' | 'profile';

function ResearchSection({
  id,
  title,
  variant,
  children,
}: {
  id: string;
  title: string;
  variant: Variant;
  children: ReactNode;
}) {
  if (variant === 'profile') {
    /* On the member profile: production's DetailsSection, so the research
       sits with Teams and Experience as one more section of the same page. */
    return (
      <DetailsSection classes={{ root: s.profileSection }}>
        <DetailsSectionHeader title={title} />
        {children}
      </DetailsSection>
    );
  }
  return (
    <section className={s.card} aria-labelledby={id}>
      <h2 id={id} className={s.sectionTitle}>
        {title}
      </h2>
      {children}
    </section>
  );
}

/* ---------- 1. Find a fit ---------- */

function CurrentResearch({ r, variant = 'page' }: { r: Researcher; variant?: Variant }) {
  return (
    <ResearchSection id="current-research" title="Current research" variant={variant}>
      {/* The question is the section's body, not a second headline; recency is its meta line. */}
      <div className={s.research}>
        <p className={s.researchLine}>{r.researchLine}</p>
        <p className={s.updated}>{formatUpdated(r.updatedAt)}</p>
      </div>

      {(variant === 'page' || r.methods.length > 0) && (
        <dl className={s.facets}>
          {/* On the member profile the topics are the header's tags, so the
            section keeps only Methods & tools. */}
          {variant === 'page' && (
            <div className={s.facet}>
              <dt className={s.facetLabel}>Topics</dt>
              <dd className={s.tags}>
                {r.topics.map((t) => (
                  <Tag key={t} value={t} variant="secondary" tagsLength={r.topics.length} />
                ))}
              </dd>
            </div>
          )}
          {r.methods.length > 0 && (
            <div className={s.facet}>
              <dt className={s.facetLabel}>Methods &amp; tools</dt>
              <dd className={s.tags}>
                {r.methods.map((m) => (
                  <Tag key={m} value={m} tagsLength={r.methods.length} className={s.tagFull} />
                ))}
              </dd>
            </div>
          )}
        </dl>
      )}
    </ResearchSection>
  );
}

/* ---------- 2. Check the work ---------- */

function SelectedWork({ r, variant = 'page' }: { r: Researcher; variant?: Variant }) {
  if (r.works.length === 0) return null;
  return (
    <ResearchSection
      id="selected-work"
      title={variant === 'profile' ? `Selected work (${r.works.length})` : 'Selected work'}
      variant={variant}
    >
      <ul className={s.works}>
        {r.works.map((w) => (
          <li key={w.title}>
            <a className={s.work} href={w.url} target="_blank" rel="noreferrer">
              <span className={s.workIcon} aria-hidden>
                {WORK_ICONS[w.type]}
              </span>
              <span className={s.workBody}>
                <span className={s.workTitle}>{w.title}</span>
                <span className={s.workMeta}>
                  <Badge>{w.type}</Badge>
                  <span>{w.year}</span>
                  <span aria-hidden>·</span>
                  <span>{w.host}</span>
                </span>
              </span>
              <ExternalIcon />
            </a>
          </li>
        ))}
      </ul>
    </ResearchSection>
  );
}

/* ---------- 3. Find a reason to contact (rail) ---------- */

/*
 * profile-shared/GetInTouchCard, which the member and team profiles also try
 * in their rail. The press is the one those profiles use: Schedule Meeting
 * when the researcher has office hours, Request an intro when not. Never both.
 */
function GetInTouch({ r }: { r: Researcher }) {
  const intro = useRequestIntro();
  return (
    <>
      <GetInTouchCard reasons={{ problem: r.openProblem, offer: r.offers, seek: r.seeks }}>
        {r.officeHours ? (
          <ScheduleMeetingPress href={r.officeHours} name={r.name} />
        ) : (
          <IntroPress
            name={r.name}
            primary
            requested={intro.requested(r.id)}
            onRequest={() => intro.request({ uid: r.id, name: r.name, kind: 'member' })}
          />
        )}
      </GetInTouchCard>
      {intro.layer}
    </>
  );
}

/* ---------- Layout "On member profile" ---------- */

type ProfileTab = 'research' | 'profile';

/**
 * The alternative (2026-12-03): no separate research page linking out to
 * "Member profile on LabOS". The researcher's own member profile (the Cover
 * frame from profile-simplified) carries every research field:
 * - Header: identity, the topics as its tags, Follow + the contact press.
 * - Research tab (first): Current research (line, methods & tools) and
 *   Selected work, as two member-profile sections.
 * - Profile tab: the member sections (Teams here; Experience, Contributions
 *   and Repositories in the real profile).
 * - Right column: Get in touch about (the reasons) and Details (ORCID,
 *   location) — the card that used to hold the link out.
 */
function ResearcherOnProfile({ r }: { r: Researcher }) {
  const [tab, setTab] = useState<ProfileTab>('research');
  const intro = useRequestIntro();
  const follow = useFollow(r.name);
  const avatar = useDefaultAvatar(r.name);
  const reasons = { problem: r.openProblem, offer: r.offers, seek: r.seeks };
  const hasReasons = Boolean(r.openProblem || r.offers || r.seeks);

  return (
    <div className={cs.page}>
      <div className={cs.container}>
        <Link href={DIRECTORY_PATH} className={s.back}>
          <ArrowLeftIcon /> Researchers
        </Link>
        <Hero
          picture={avatar}
          name={r.name}
          facts={
            <>
              <span>{r.role}</span>
              <span className={cs.dot} aria-hidden="true">
                ·
              </span>
              <span className={cs.factStrong}>{r.team}</span>
              {r.location && (
                <>
                  <span className={cs.dot} aria-hidden="true">
                    ·
                  </span>
                  <span className={cs.factIcon}>
                    <PinIcon />
                    {r.location}
                  </span>
                </>
              )}
            </>
          }
          tags={r.topics.map((title) => ({ title }))}
          presses={
            <>
              <FollowPill
                following={follow.following}
                onToggle={follow.toggle}
                name={r.name}
                size="s"
                className={cs.press}
              />
              {r.officeHours ? (
                <button
                  type="button"
                  className={clsx(office.primaryButton, mp.scheduleBtn, mp.scheduleBtnS, cs.press)}
                  onClick={() => window.open(r.officeHours, '_blank', 'noopener')}
                >
                  <CalendarBlankIcon className={mp.scheduleGlyph} aria-hidden="true" />
                  Schedule Meeting
                </button>
              ) : (
                <RequestIntroButton
                  requested={intro.requested(r.id)}
                  onClick={() => intro.request({ uid: r.id, name: r.name, kind: 'member' })}
                  name={r.name}
                  size="s"
                  className={cs.press}
                />
              )}
            </>
          }
          tabs={
            <Tabs
              value={tab}
              onValueChange={(v) => setTab(v as ProfileTab)}
              tabs={[
                { value: 'research', label: 'Research' },
                { value: 'profile', label: 'Profile' },
              ]}
              classes={{ root: cs.tabs }}
            />
          }
        />

        <Body
          main={
            tab === 'research' ? (
              <>
                <CurrentResearch r={r} variant="profile" />
                <SelectedWork r={r} variant="profile" />
              </>
            ) : (
              <DetailsSection classes={{ root: s.profileSection }}>
                <DetailsSectionHeader title="Teams (1)" />
                <DetailsSectionGreyContentContainer>
                  <div className={s.teamRow}>
                    <span className={s.teamName}>{r.team}</span>
                    <span className={s.teamRole}>{r.role}</span>
                  </div>
                </DetailsSectionGreyContentContainer>
              </DetailsSection>
            )
          }
          side={
            <>
              {/* The presses are in the header, so the card holds the reasons only. */}
              {hasReasons && <GetInTouchCard reasons={reasons} />}
              <SideCard title="Details">
                <SideLines
                  lines={[
                    ...(r.orcid
                      ? ([
                          [
                            'ORCID',
                            <a
                              key="orcid"
                              className={s.factLink}
                              href={`https://orcid.org/${r.orcid}`}
                              target="_blank"
                              rel="noreferrer"
                            >
                              {r.orcid}
                            </a>,
                          ],
                        ] as [string, ReactNode][])
                      : []),
                    ...(r.location ? ([['Location', r.location]] as [string, ReactNode][]) : []),
                    ['Research line updated', formatUpdated(r.updatedAt).replace(/^Updated /, '')],
                  ]}
                />
              </SideCard>
            </>
          }
        />
      </div>
      {intro.layer}
      {follow.layer}
    </div>
  );
}

/* ---------- Identity facts (rail) ---------- */

function Details({ r }: { r: Researcher }) {
  return (
    <section className={clsx(s.card, s.railCard)} aria-labelledby="details">
      {/* Team and location already sit in the header; this card is only where else to look. */}
      <h2 id="details" className={s.railTitle}>
        Links
      </h2>
      <ul className={s.facts}>
        {r.orcid && (
          <li className={s.fact}>
            <OrcidIcon />
            <a className={s.factLink} href={`https://orcid.org/${r.orcid}`} target="_blank" rel="noreferrer">
              ORCID {r.orcid}
            </a>
          </li>
        )}
        <li className={s.fact}>
          <PersonIcon />
          <Link className={s.factLink} href={MEMBER_PROFILE_PATH}>
            Member profile on LabOS
          </Link>
        </li>
      </ul>
    </section>
  );
}

/* ---------- Icons (16px, currentColor) ---------- */

const svgProps = {
  width: 16,
  height: 16,
  viewBox: '0 0 16 16',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.4,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
};

const WORK_ICONS: Record<WorkType, ReactNode> = {
  Paper: (
    <svg {...svgProps}>
      <path d="M9.5 1.5h-5a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h7a1 1 0 0 0 1-1v-9l-3-3Z" />
      <path d="M9.5 1.5v3h3M5.5 8h5M5.5 10.5h5" />
    </svg>
  ),
  Preprint: (
    <svg {...svgProps}>
      <path d="M9.5 1.5h-5a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h7a1 1 0 0 0 1-1v-9l-3-3Z" />
      <path d="M9.5 1.5v3h3M5.5 8h3M5.5 10.5h2" />
    </svg>
  ),
  'Technical note': (
    <svg {...svgProps}>
      <path d="M2.5 3.5h11v9h-11z" />
      <path d="M5 6.5h6M5 9h4" />
    </svg>
  ),
  Code: (
    <svg {...svgProps}>
      <path d="m5.5 4.5-3.5 3.5 3.5 3.5M10.5 4.5 14 8l-3.5 3.5" />
    </svg>
  ),
  Dataset: (
    <svg {...svgProps}>
      <ellipse cx="8" cy="3.5" rx="5" ry="2" />
      <path d="M3 3.5v9c0 1.1 2.24 2 5 2s5-.9 5-2v-9M3 8c0 1.1 2.24 2 5 2s5-.9 5-2" />
    </svg>
  ),
};

const OrcidIcon = () => (
  <svg {...svgProps}>
    <circle cx="8" cy="8" r="6" />
    <path d="M6 7v4M6 5h.01M8.5 11V7h1a2 2 0 0 1 0 4h-1Z" />
  </svg>
);

const PersonIcon = () => (
  <svg {...svgProps}>
    <circle cx="8" cy="5.5" r="2.5" />
    <path d="M3 13.5a5 5 0 0 1 10 0" />
  </svg>
);

const ArrowLeftIcon = () => (
  <svg {...svgProps} strokeWidth={1.5}>
    <path d="M10 12 6 8l4-4" />
  </svg>
);

const ExternalIcon = () => (
  <svg {...svgProps} className={s.externalIcon} width={14} height={14}>
    <path d="M9.5 2.5h4v4M13.5 2.5 7 9M11.5 9.5v3a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1h3" />
  </svg>
);
